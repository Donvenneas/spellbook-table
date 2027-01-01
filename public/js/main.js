import { Game, Abort, RULES } from './engine.js';
import { deckHealth, healthSuggestions, HEALTH_TEMPLATE } from './dechealth.js';
import { preconList, preconText } from './precons.js';
import { sampleHands, goldfishRuns, atLeast } from './goldfish.js';
import { dekXml, arenaText, checklistText } from './deckexport.js';
import { importCollection, clearCollection, summary as collectionSummary, missingCards, hasCollection, reloadCollection, exportCollection } from './collection.js';
import { openCollView } from './collview.js';
import { HISTORY, history as savedGames, totals, recordHistory, clearHistory, gameEntry } from './stats16.js';
import { achievementList, checkAchievements } from './achievements.js';
import { overviewHtml, statsHtml, achievementsHtml } from './profile16.js';
import { makeBackup, readBackup, restoreData, backupSummary, checkData, badDecks } from './backup.js';
import { autoBackup, listBackups, getBackup, backupToOffer, errorList, clearErrors, watchErrors, scrub } from './keepsafe.js';
import { newCup, pairRound, recordPod, roundDone, standings, standingsText } from './friendcup.js';
import { Agent, STYLES, guessStyle, wantsLookahead } from './ai.js';
import { loadDeck, parseText, archidektFolder, archidektDeckText } from './decks.js';
import { sf, fetchCollection, onNetStatus, normalize } from './scryfall.js';
import { planarCards } from './planar.js';
import { momirSource } from './momir.js';
import { vanguardCards, pickAvatars, playableAvatars, checkedAvatars, avatarLabel, avatarTitle } from './vanguard.js';
import { listDecks, saveDeck, deleteDeck, copyName, deckMeta, withMeta, commandersOf, versions, diffLists } from './library.js';
import { BUILT_IN, puzzleDeckText, validPuzzle, boardToPuzzle, cleanPuzzle } from './puzzles.js';
import { initPuzzleEditor } from './puzzleedit.js';
import { startTour } from './tour.js';
import { buildReplayHtml } from './replayexport.js';
import { setPool, sealedPools, runDraft, buildDeck, deckText as limitedDeckText, DECK_SIZE, SUGGESTED_SETS, makePack, buildLimited, limitedText, cubePacker, cubeNames, loadRatings } from './limited.js';
import { boosterData, boosterPacker } from './boosters.js';
import { combosIn, fetchSpellbook, fetchSpellbookBracket, almostCombos, comboPlay } from './combos.js';
import { pinCards, pinReport } from './scryfall.js';
import { REPLAY_FORMAT, snapshotDecks, tableSpellbook, checkReplay, readingChanges, replayShapeProblem } from './replaydata.js';
import { coverage, analyzeCard } from './effects.js';
import { TableView, installPreview, installDetails, installLifeHistory, foldTurn, Sound } from './ui.js';
import { Music } from './music.js';
import { Mixer } from './mixer3.js';
import { Sfx } from './sound3.js';
import { sceneFor, tension } from './score3.js';
import { table3d } from './table3d.js';
import { inspect3 } from './inspect3.js';
import { motionOff } from './fx.js';
import { HumanAgent, HumanUI, SeatUI, setYourMoveHook } from './human.js';
import { watchSync, cleanMarks, lastMark, marksUpTo } from './sync16.js';
import { Room, RemoteUI, snapshot, TURN_CLOCKS, DROP_POLICIES, askDraftPick } from './net.js';
// (a friend's time bank counts down on their board while they decide)
setInterval(() => { if (view && game && !game.over && [...remoteUIs.values()].some(u => u.waiting && u.clockMode !== 'off')) view.render(); }, 1000);
import { qrSvg } from './qr.js';
import { recordGame, learnedSummary, learnedStyle, forgetDeck, learnAs, mastery, deckKey, learnedBonus } from './learn.js';
import { ladder, recordRanked, newSeason, rankOf, aiRating, PLACEMENT, challenges, recordChallenges, checkBadges, badges, BADGE_LIST } from './progress.js';
import { CEDH_PRESETS } from './presets.js';
import { BRACKETS, BRACKET_NOISE, estimateBracket, bracketDifferences } from './brackets.js';
import { TABLE_RULES, RULE_KEYS, cleanRules, deckBreaks, breaksText } from './tablerules.js';
import { DEALS, DEAL_KEYS, cleanStart } from './opening12.js';
import { tableLine, deckSummary as tableDeckSummary, fitsTable, builtVsPlays } from './table12.js';
import { openDeckPicker, fixToFit } from './deckpick.js';
import { boards, board, numberOne, playerLevel, eventNow, countdown as countdownTo0, FINISHES, earnedFinishes, deckRank, finishFor } from './records12.js';
import { commanderPack, commanderPool, makePack as cmdPack, aiKeep, fitScore, popularity, roleOf, deckPanel, finishList, rng as draftRng, PACKS, KEEP, SYNERGY_RANGE, THEME_NAMES } from './cmddraft.js';
import { MenuScene } from './menu3.js';
import { LOOK, look, applyLook, presetOf, applyPreset, PRESETS, PRESET_KEYS, STYLES as STYLES3, styleOf, applyStyle, measureFps, watchFrames, installTilt } from './look12.js';
import { graphicsReport } from './steady3.js';
import { showCaptions } from './captions3.js';
import { stage } from './stage3.js';
import { showDice, firstBanner } from './dice12.js';
// One choice for how well the AI seats play (setup screen; the numbers are in aiskill.js). 'auto' goes by the seat's bracket.
import { LEVELS, levelOf, levelSetup, cleanSkill, giveSkill } from './aiskill.js';
const levelNow = (/** @type {any} */ k) => LEVELS[levelOf(k) || ''] || null;
import { topCommanders, ddbDecks, edhtop16Name, offlineSince, compareWithMeta, trendHistory } from './cedhdata.js';
import { Rules } from './rules.js';
import { esc, plainOf, sleep, store, symbolize, makeRng, whenText, dayText, numText, installImageFallback, reactionAllowed, imgUrl } from './util.js';
import { after, every } from './timers.js';
import { prefs, firstRun } from './prefs.js';
import { SEAT_COLORS, deckText, runOnCores, gameFromSummary } from './cores.js';
import { showImages, showStorage, openHelp } from './windows.js';
import { FORMATS, formatOf, isFormat, baseKey, checkDeck } from './formats.js';
import { isHouse } from './houserules.js';
import { openHouse, formatOptions } from './houseui.js';
import { AVATARS, BACKS, avatarById, backById, skinBack, unlocked, unlockText, pickerHtml } from './cosmetics.js';
import { LANGS, startI18n } from './i18n.js';
import { LESSONS, lessonsDone, markLesson, lessonPuzzle, coachHtml } from './tutorial.js';
import { CHAPTERS, storyDone, markChapter, chapterOpen, chapterPuzzle } from './story.js';
import { DIFFICULTY, NODE, runState, stats, startRun, abandonRun, yourDeck, rivalDeck, fightLife, currentChoices, rewardChoices, fightOver, takeReward, eventFor, resolveEvent, actName, MODIFIERS, runCode, parseRunCode } from './campaign.js';
import { encodeChallenge, decodeChallenge, challengeLink } from './challenge.js';
import { openBuilder } from './builder.js';
import { openDeckWizard, readingAs } from './deckwiz13.js';
import { SIGILS, sigilsFor, sigilShown, PLAYMATS, unlockProgress, seasonMarks, eventBonus } from './looks14.js';
import { openHostSheet } from './hostsheet14.js';
import { budgetWord, playsByDeck, mostPlayed, preconIsUB, builderInitials, filterShelf, surprise } from './shelves14.js';
import { friendsChecklist, newSince, TILE_SINCE, glossify } from './help14.js';
import { startExtras14, onGame14, resultsExtras14, paceWait, quiet14, buzz14, installGameKeys14 } from './extras14.js';
import { unpackDeck, deckFromHash } from './share13.js';
import { tableCard, packTable, versionNote, cleanTableName } from './lobby13.js';
import { openTables } from './tables13.js';
import { startModals, modalOpen, askUser, notice, loadingRows, emptyState, errorBox } from './dialogs.js';
import { lineChart, statTiles, curveChart, pipChart, typeChart, countSources, bracketScale } from './deckcharts.js';
import { Tabletop, renderTabletop } from './manual.js';
import { tableText, dealRoles } from './kingdoms.js';
import { setsState, checkSets, draftableSets, setsReleasedAfter, bundledSets } from './sets.js';
import { bulkInfo, bulkMeta, downloadBulk, removeBulk, dailyBulk, loadBulk, importBundled, importBundledPrints, printsInfo, downloadPrints, removePrints } from './bulk.js';
import { revealedCards, aiSideboard, swapText } from './match.js';
import { startSettings, showSettings, settingEntries, startFinder, plain, score } from './screens16.js';

/** @type {(id: string) => any} */
const $ = id => document.getElementById(id);
// (nine seats: the AI formats use up to four, the manual tabletop and Kingdoms up to nine)

const SPEEDS = [1900, 1050, 560, 260, 70];

const humanUI = new HumanUI();
const els = {
  table: $('table'), log: $('log'), spotlight: $('spotlight'), turnLabel: $('turnLabel'), phaseTrack: $('phaseTrack'),
  zoneModal: $('zoneModal'), zoneTitle: $('zoneTitle'), zoneCards: $('zoneCards'),
};

// ---------- real-time clock: speed, pause, single-step and fast-forward (for replays and skipping)
class Clock {
  constructor() {
    this.speed = +$('speed').value; this.paused = false; this.credits = 0; this.aborted = false; this.waiters = [];
    this.skip = 0; this.untilTurn = false; this.untilEnd = false; this.untilLive = false; this.fast = 0;
    /** @type {number} when the loop being shown began (item 2164) */ this.loopT0 = 0;
    /** @type {Promise<any> | null} */ this.hold = null;
  }
  get ff() { return this.skip > 0 || this.untilTurn || this.untilEnd || this.untilLive; }
  // (Round 12, item 2164) inLoop: the engine is playing a recognised loop, which it times at 0; the loop playback
  // setting decides how long it is shown for (timing only: the steps are the same)
  async beat(w = 1, inLoop = false) {
    if (this.aborted) throw new Abort();
    if (inLoop && !this.ff) {
      const mode = prefs.loopPlay || 'instant';
      if (!this.loopT0) this.loopT0 = performance.now();
      const left = ({ quick: 5000, cinematic: 9000, calm: 9000, full: Infinity })[mode] ?? 0;
      if (performance.now() - this.loopT0 < left) w = mode === 'full' ? 0.5 : 0.25;
      document.body.classList.toggle('loop-calm', mode === 'calm');
    } else if (this.loopT0) { this.loopT0 = 0; document.body.classList.remove('loop-calm'); }
    while (this.paused && this.credits <= 0 && !this.ff) {
      await new Promise(r => this.waiters.push(r));
      if (this.aborted) throw new Abort();
    }
    if (this.ff) {
      if (this.skip > 0) this.skip--;
      // Yield now and then so the page stays responsive while fast-forwarding
      if (++this.fast % 150 === 0) await sleep(0);
      if (this.aborted) throw new Abort();
      return;
    }
    // (Round 12) something on screen the game waits for, such as the turn-order dice (timing only)
    if (this.hold) { const h = this.hold; this.hold = null; await h; if (this.aborted) throw new Abort(); }
    const stepping = this.paused;
    if (stepping) this.credits--;
    await sleep(stepping ? 120 : SPEEDS[this.speed] * w);
    // (Round 12, item 2376) the AI pace setting: a short pause on AI turns (timing only)
    if (!stepping && !inLoop) { const pw = paceWait(game, setup, this.ff); if (pw) await sleep(pw * w); }
    if (this.aborted) throw new Abort();
  }
  wake() { const w = this.waiters; this.waiters = []; w.forEach(f => f()); }
  setPaused(v) { this.paused = v; this.wake(); }
  step() { this.credits++; this.wake(); }
  abort() { this.aborted = true; this.wake(); }
}

// ---------- seats
const saved = store('ct.seats') || [];
// Each format keeps its own deck sources (a Standard list and a Commander list don't mix)
const savedSources = store('ct.sources') || {};
const allSeats = SEAT_COLORS.map((color, i) => ({
  color,
  name: saved[i]?.name || ['Amber', 'Azure', 'Violet', 'Jade', 'Crimson', 'Gold', 'Teal', 'Rose', 'Lilac'][i],
  source: saved[i]?.source || '',
  style: saved[i]?.style || 'auto',
  bracket: saved[i]?.bracket ?? null,
  deck: null,
  // (set later: the rival in this seat and the deck it brought, a friend's choice in the lobby)
  /** @type {string | null} */ rivalKey: null, /** @type {string | null} */ rivalSource: null, /** @type {string | null} */ lobbyChoice: null, /** @type {any} (items 2106, 2113) */ lobbySummary: null, /** @type {any} */ lobbyFit: null, /** @type {string | null} (Vanguard: the avatar picked for this seat) */ vanguard: null,
}));
// The table's format (formats.js): seats in play are the first `seats` of the four
let formatKey = isFormat((store('ct.prefs') || {}).format) ? (store('ct.prefs') || {}).format : 'commander';
const fmt = () => formatOf(formatKey);
// Commander's own controls (brackets, precons, table rules): Commander, and custom formats built on it
const isEdh = () => baseKey(formatKey) === 'commander';
// How many seats the table has: the format's, or for the manual formats the number chosen (2–9, Kingdoms 5–9)
function seatCount() {
  const f = fmt();
  if (!f.manual) return f.seats;
  const n = +(store('ct.prefs') || {}).tablePlayers || f.seats;
  return Math.max(f.minSeats || 2, Math.min(f.maxSeats || 9, n));
}
let seats = allSeats.slice(0, seatCount());
// The manual tabletop (no rules engine): the tabletop format, or Kingdoms with its Table set to manual
function tableManual() { const f = fmt(); return !!f.manual && !(f.roles && (prefs.kingdomsMode || 'engine') === 'engine'); }

function setFormat(key, { quiet = false } = {}) {
  if (!isFormat(key) || key === formatKey) { syncFormatUI(); return; }
  // Keep this format's deck sources, bring back the new format's
  savedSources[formatKey] = allSeats.map(s => s.source);
  formatKey = key;
  const back = savedSources[key] || [];
  allSeats.forEach((s, i) => { s.source = back[i] || ''; s.deck = null; });
  store('ct.sources', savedSources);
  seats = allSeats.slice(0, seatCount());
  prefs.format = key;
  store('ct.prefs', prefs);
  match = null;
  persist();
  syncFormatUI();
  renderSeats();
  if (!quiet) $('setupStatus').textContent = `${fmt().name}: ${fmt().about}.`;
}
// Show the controls that fit the format (brackets, cEDH and Commander-only modes for Commander)
function syncFormatUI() {
  const f = fmt();
  $('formatSel').innerHTML = formatOptions(formatKey);
  $('formatSel').value = formatKey;
  $('btnHouse').textContent = f.house ? 'Edit format…' : 'Make your own…';
  $('bestOfWrap').hidden = !f.bo3;
  // Manual tables (the tabletop and Kingdoms): how many players, and the starting life
  $('tablePlayersWrap').hidden = !f.manual;
  $('tableLifeWrap').hidden = !f.manual || !!f.roles;
  $('kingdomsModeWrap').hidden = !f.roles;
  $('kingdomsMode').value = prefs.kingdomsMode || 'engine';
  $('rankedWrap').hidden = !!f.manual;
  if (f.manual) {
    const lo = f.minSeats || 2, hi = f.maxSeats || 9;
    $('tablePlayers').innerHTML = Array.from({ length: hi - lo + 1 }, (_, k) => lo + k).map(n => `<option value="${n}" ${n === seatCount() ? 'selected' : ''}>${n}${f.roles ? ` (${tableText(n)})` : ''}</option>`).join('');
    $('tableLife').value = String(prefs.tableLife || 40);
  }
  $('bestOfSel').value = String(prefs.bestOf || 1);
  // (Vanguard: the avatars for the seats' pickers, from Scryfall once)
  if (f.vanguard && !vanguardList.length) vanguardCards().then(l => { vanguardList = playableAvatars(l); if (fmt().vanguard) renderSeats(); }).catch(() => {});
  $('formatAbout').textContent = f.about;
  $('setupTitle').textContent = f.manual ? `${f.roles ? 'Kingdoms' : 'Manual tabletop'}: seat ${seatCount()} decks` : f.seats === 2 ? `Seat two ${f.name} decks` : `Seat ${['', '', 'two', 'three', 'four', 'five', 'six'][f.seats] || f.seats} decks`;
  $('setupIntro').textContent = f.commander
    ? "Paste a deck link from Archidekt, Moxfield, MTGGoldfish or TappedOut. You can also paste a plain decklist, or leave a seat empty to get a random deck built from Scryfall's EDHREC rankings."
    : `Paste a deck link from Archidekt, Moxfield, MTGGoldfish or TappedOut, or a decklist (MTG Arena and MTGO exports keep their sideboard). Leave a seat empty for a random ${f.name} deck.`;
  // Brackets, cEDH data, budget random decks and puzzles are Commander's own; Draft / Sealed works from
  // any format (it switches the table to Commander or Limited)
  const edh = isEdh();
  for (const id of ['btnCedh', 'btnMeta', 'btnBracketTable', 'btnPuzzles']) if ($(id)) $(id).hidden = !edh;
  for (const id of ['tableBracket', 'budgetMode']) if ($(id)) $(id).closest('label').hidden = !edh;
}

function renderSeats() {
  queueMicrotask(renderTableLine);
  $('seats').innerHTML = seats.map((s, i) => `
    <div class="seat" style="--pc:${s.color}" data-i="${i}">
      <div class="seat-top">
        <span class="grip" draggable="true" title="Drag onto another seat to swap them" aria-hidden="true">⠿</span>
        <span class="dot"></span>
        <input class="input sname" value="${esc(s.name)}" maxlength="24" aria-label="Player name">
        <select class="sstyle" aria-label="AI play style" title="${tableManual() ? 'Who plays this seat (no AI at a manual table)' : 'Who plays this seat: an AI style, you, or a friend online'}">
          ${tableManual() ? '' : `<option value="auto">Auto style</option>
          ${Object.entries(STYLES).map(([k, v]) => `<option value="${k}" ${s.style === k ? 'selected' : ''}>${v}</option>`).join('')}`}
          <option value="human" ${s.style === 'human' || (tableManual() && s.style !== 'remote') ? 'selected' : ''}>${tableManual() ? 'Played on this PC' : 'You play this seat'}</option>
          <option value="remote" ${s.style === 'remote' ? 'selected' : ''}>A friend plays this seat (online)</option>
        </select>
        ${isEdh() ? `<select class="sbracket" aria-label="Commander bracket" title="Commander bracket: shapes random decks and how sharply the AI plays">${bracketOptions(s.bracket)}</select>` : ''}
        ${fmt().vanguard ? `<select class="savatar" aria-label="Vanguard avatar" title="This seat's Vanguard avatar: it changes the starting hand size and life, and its ability works from the command zone"><option value="">Random avatar</option>${vanguardList.map(c => `<option value="${esc(c.name)}" title="${avatarTitle(c)}" ${s.vanguard === c.name ? 'selected' : ''}>${esc(avatarLabel(c))}</option>`).join('')}</select>` : ''}
        <button class="btn small schoose" title="Choose a deck: your library and ready decks, with stats and whether each fits this table">Change deck</button>
        <button class="btn small srandom" title="${isEdh() ? 'Random deck (within the bracket, if one is chosen)' : `Random ${esc(fmt().name)} deck`}">Random</button>
      </div>
      <textarea class="input ssource" spellcheck="false" placeholder="${fmt().commander ? `https://archidekt.com/decks/…   ·   https://moxfield.com/decks/…   ·   or paste a list:
1 Atraxa, Praetors' Voice *CMDR*
1 Sol Ring
…` : `https://archidekt.com/decks/…   ·   https://www.mtggoldfish.com/deck/…   ·   or paste a list:
Deck
4 Lightning Bolt
…
Sideboard
2 Pyroblast`}">${esc(s.source)}</textarea>
      <div class="seat-status">${s.deck ? deckSummary(s.deck, i) : '<span>Empty seat — a random deck will be generated.</span>'}</div>
    </div>`).join('');
  $('seats').querySelectorAll('.seat').forEach(el => {
    const s = seats[+el.dataset.i];
    // Drag a seat's grip onto another seat to swap the two (colors stay with the position)
    el.querySelector('.grip').addEventListener('dragstart', e => { e.dataTransfer.setData('text/seat', el.dataset.i); e.dataTransfer.effectAllowed = 'move'; });
    el.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('text/seat')) { e.preventDefault(); el.classList.add('dragover'); } });
    el.addEventListener('dragleave', () => el.classList.remove('dragover'));
    el.addEventListener('drop', e => {
      el.classList.remove('dragover');
      const from = +e.dataTransfer.getData('text/seat'), to = +el.dataset.i;
      if (Number.isNaN(from) || from === to) return;
      e.preventDefault();
      const keys = ['name', 'source', 'style', 'deck', 'bracket'];
      const a = Object.fromEntries(keys.map(k => [k, seats[from][k]]));
      keys.forEach(k => { seats[from][k] = seats[to][k]; seats[to][k] = a[k]; });
      persist();
      renderSeats();
    });
    el.querySelector('.sname').addEventListener('input', e => { s.name = e.target.value; persist(); });
    el.querySelector('.sstyle').addEventListener('change', e => {
      // Several seats played here make a hotseat game (the device is passed between decisions)
      s.style = e.target.value;
      persist();
      const humans = seats.filter(o => o.style === 'human').length;
      $('setupStatus').textContent = humans > 1 ? `Hotseat: ${humans} people share this PC. Before each person's decision, the hands are hidden until they click "I'm ready".` : '';
    });
    el.querySelector('.ssource').addEventListener('input', e => { s.source = e.target.value; s.deck = null; persist(); });
    el.querySelector('.sbracket')?.addEventListener('change', e => { s.bracket = e.target.value ? +e.target.value : null; if (/^(random)?$/i.test(s.source.trim())) s.deck = null; persist(); renderSeats(); });
    el.querySelector('.savatar')?.addEventListener('change', e => { s.vanguard = e.target.value || null; });
    el.querySelector('.schoose').addEventListener('click', () => chooseDeck(+el.dataset.i));
    el.querySelector('.srandom').addEventListener('click', () => { s.source = 'random'; s.deck = null; el.querySelector('.ssource').value = 'random'; persist(); });
  });
}

function deckSummary(d, i) {
  const n = d.commanders.length + d.cards.reduce((a, c) => a + c.qty, 0);
  const combos = combosIn([...d.commanders, ...d.cards.map(c => c.card)], d.spellbook);
  const cov = coverage(d);
  const cmdFormat = isEdh();
  const est = estimateBracket(d);
  const want = cmdFormat ? seats[i]?.bracket : null;
  const over = want && est.bracket > want;
  // (Round 12, item 2109) at a rule 0 table, banned and non-Commander cards are allowed: their warnings become one note
  const legal = w => /banned|not legal|isn't legal|aren't legal/i.test(w);
  const warns = prefs.rule0 ? d.warnings.filter(w => !legal(w)) : d.warnings;
  const rule0Note = prefs.rule0 && d.warnings.some(legal) ? '<br><span class="muted">Rule 0 table: banned and non-Commander cards allowed.</span>' : '';
  // (item 2102) the table rules this deck breaks, with the cards that do it
  const against = breaksText(deckBreaks(d, cleanRules(prefs.tableRules), cs => combosIn(cs, d.spellbook)));
  const side = (d.sideboard || []).reduce((a, c) => a + c.qty, 0);
  const m = mastery(learnAs(d));
  const lv = `<span class="mastery-chip" title="Deck mastery: ${m.games} games, ${m.wins} wins${m.next ? ` · ${m.span - m.into} points to level ${m.level + 1}` : ' · top level'}">Lv ${m.level}</span>`;
  // (item 2125) a loaded deck says it's ready
  return `<span class="ready-chip" title="This seat's deck is loaded">✓ Ready</span><span class="thumb" style="background-image:url('${deckArt(d)}')">${lv}</span>
    <span><b>${esc(d.deckName)}</b> · ${n} cards${side ? ` + ${side} sideboard` : ''} · plays ${esc(STYLES[guessStyle(d)])} · <span class="${cov.pct < 70 ? 'warn' : ''}" title="Share of non-basic cards the simulator understands at least part of">${cov.pct}% understood</span>
    ${cmdFormat ? `· <span class="bracket-chip b${est.bracket}" title="${esc(est.reasons.join(' · ') || 'No Game Changers, two-card combos, extra turns or mass land destruction')}">Bracket ${est.bracket}: ${BRACKETS[est.bracket].name}</span>` : ''}${cmdFormat && d.sbBracket ? `
    <span class="bracket-chip sb ${d.sbBracket.about ? `b${d.sbBracket.about}` : 'b5'}" title="Commander Spellbook's estimate: ${esc(d.sbBracket.name)}${d.sbBracket.about ? `, roughly bracket ${d.sbBracket.about}` : ''} (${d.sbBracket.gameChangers} Game Changers, ${d.sbBracket.twoCard} two-card combos by its count)${esc(bracketDifferences(est, d.sbBracket).map(s => `\n• ${s}`).join(''))}">Spellbook: ${esc(d.sbBracket.name)}</span>${d.sbBracket.banned?.length ? ` <span class="warn">Banned in Commander: ${d.sbBracket.banned.map(esc).join(', ')}</span>` : ''}` : ''}
    <button class="btn small sview" data-i="${i}">View deck</button> <button class="btn small sedit" data-i="${i}">Edit</button> <button class="btn small sbuild" data-i="${i}" title="Open this deck in the full-screen deck builder">Builder</button>${against ? `<br><span class="warn">${esc(against)}</span>` : ''}${over ? `<br><span class="warn">This deck plays at bracket ${est.bracket}, above the seat's bracket ${want}: ${esc(est.reasons[0] || '')}</span>` : ''}${combos.length ? `<br><span class="combos">${combos.length} combo${combos.length === 1 ? '' : 's'}: ${combos.slice(0, 5).map(c => esc(c.label)).join(', ')}${combos.length > 5 ? `, and ${combos.length - 5} more` : ''}</span>` : ''}${warns.length ? `<br><span class="warn">${warns.slice(0, 3).map(esc).join('<br>')}</span>` : ''}${rule0Note}</span>`;
}

// A deck's picture: its commander, else its most-played nonland card
function deckArt(d) {
  if (d.commanders[0]) return d.commanders[0].art;
  const pick = [...d.cards].filter(c => !/\bland\b/i.test(c.card.typeLine)).sort((a, b) => b.qty - a.qty || (b.card.cmc || 0) - (a.card.cmc || 0))[0] || d.cards[0];
  return pick?.card.art || '';
}

function persist() { store('ct.seats', allSeats.map(({ name, source, style, bracket }) => ({ name, source, style, bracket }))); }
function bracketOptions(sel) {
  return '<option value="">Any bracket</option>' + Object.entries(BRACKETS).map(([n, b]) => `<option value="${n}" ${+sel === +n ? 'selected' : ''}>Bracket ${n}: ${b.name}</option>`).join('');
}

function seatStatus(i, html, cls = '') {
  const el = $('seats').querySelector(`.seat[data-i="${i}"] .seat-status`);
  if (el) { el.className = `seat-status ${cls}`; el.innerHTML = html; }
}

// Load a seat's deck, then ask Commander Spellbook for every combo in it
// (a replay from format 7 on brings the Spellbook combos it was played with: savedSpellbook, and nothing is asked)
async function loadSeatDeck(s, status, savedSpellbook = null) {
  // (Round 12, item 2108) a precons-only table deals each empty or random seat an official precon (MTGJSON)
  let source = s.source;
  if (prefs.preconsOnly && isEdh() && /^(random)?$/i.test(String(source).trim())) {
    const list = await preconList().catch(() => []);
    if (list.length) source = `precon:${list[Math.floor(Math.random() * list.length)].file}`;
  }
  s.deck = await loadDeck(source, status, { bracket: prefs.preconsOnly ? 2 : s.bracket, budget: prefs.budget || 'any', format: formatKey, avoid: cleanRules(prefs.tableRules) });
  s.deck.format = formatKey;
  if (savedSpellbook) { s.deck.spellbook = JSON.parse(JSON.stringify(savedSpellbook)); s.deck.sbBracket = null; return s.deck; }
  status('Checking Commander Spellbook for combos…');
  try { s.deck.spellbook = await fetchSpellbook(s.deck); } catch (e) {
    s.deck.warnings.push(`Couldn't reach Commander Spellbook (${e.message}), so only the built-in combo list is used.`);
  }
  // Its bracket estimate is shown next to ours (just for comparison; it doesn't change play)
  if (isEdh()) try { s.deck.sbBracket = await fetchSpellbookBracket(s.deck); } catch { s.deck.sbBracket = null; }
  return s.deck;
}

async function loadAll() {
  const btn = $('btnLoad');
  btn.disabled = true;
  $('setupStatus').textContent = 'Loading decks…';
  let failed = false;
  // Load sequentially so Scryfall's rate limit is respected
  for (let i = 0; i < seats.length; i++) {
    const s = seats[i];
    if (s.deck && (s.deck.format || 'commander') !== formatKey) s.deck = null;
    if (s.deck) { seatStatus(i, deckSummary(s.deck, i), 'ok'); continue; }
    try {
      await loadSeatDeck(s, msg => seatStatus(i, esc(msg)));
      seatStatus(i, deckSummary(s.deck, i), 'ok');
    } catch (e) {
      failed = true;
      seatStatus(i, esc(e.message), 'err');
    }
  }
  btn.disabled = false;
  if (failed) { $('setupStatus').textContent = 'Fix the highlighted seats and try again.'; return; }
  $('setupStatus').textContent = '';
  // A manual format plays at the tabletop (no rules engine, no AI)
  if (tableManual()) return startTabletop();
  if (fmt().roles && (seats.length < 5 || seats.length > 9)) { $('setupStatus').textContent = 'Kingdoms needs 5 to 9 players: choose the number of players above.'; return; }
  // Archenemy and Planechase: the scheme or plane cards for this table (item 160)
  if (fmt().planar) {
    try { planarSet = await planarCards(fmt().planar, msg => { $('setupStatus').textContent = msg; }); $('setupStatus').textContent = ''; }
    catch (e) { $('setupStatus').textContent = `Couldn't fetch the ${fmt().planar === 'archenemy' ? 'scheme' : 'plane'} cards: ${e.message}`; return; }
  }
  // Momir Basic: the random creatures come from the card database on this PC (bundled with the game, bulk.js)
  if (fmt().momir) {
    $('setupStatus').textContent = 'Reading the card database for Momir…';
    const n = [...(await MOMIR_SOURCE.counts()).values()].reduce((a, b) => a + b, 0);
    $('setupStatus').textContent = n ? '' : "Momir Basic needs the card database, and this PC doesn't have it yet: turn on the card file in the Updates window.";
    if (!n) return;
  }
  // Vanguard (rules 54): each seat's avatar, picked or at random, saved in the game's setup
  if (fmt().vanguard) {
    try { vanguardList = playableAvatars(await vanguardCards(msg => { $('setupStatus').textContent = msg; })); vanguardSet = pickAvatars(vanguardList, seats.map(s => s.vanguard), seats.length); $('setupStatus').textContent = ''; }
    catch (e) { $('setupStatus').textContent = `Couldn't fetch the Vanguard avatars: ${e.message}`; return; }
  }
  $('setup').hidden = true;
  // Best of three: a new match with these decks
  match = fmt().bo3 && +prefs.bestOf === 3 ? newMatch() : null;
  newGame();
}

// ---------- best-of-three matches
// decks: each seat's current deck and sideboard (sideboarding between games changes them);
// games: who won each game; the winner of the match is the first to two wins
let match = null;
// Momir Basic (rules 53): the creature cards of the card database by mana value, read once when first needed
const MOMIR_SOURCE = momirSource(() => loadBulk());
// The scheme or plane cards picked for an Archenemy or Planechase table (item 160)
/** @type {any} */
let planarSet = null;
// Vanguard (rules 54): the playable avatars for the seats' pickers, and the ones picked for this table (vanguard.js)
/** @type {any[]} */
let vanguardList = [];
/** @type {any[] | null} */
let vanguardSet = null;
function newMatch() {
  return { format: formatKey, decks: seats.map(s => s.deck), originals: seats.map(s => s.deck), games: [], wins: seats.map(() => 0), firstPlayer: null, swaps: seats.map(() => []) };
}
// (a drawn game counts for nobody; after three games the match ends either way)
const matchOver = m => m && (m.wins.some(w => w >= 2) || m.games.length >= 3);
function matchScore(m) { return m.wins.join('–'); }

// ---------- game lifecycle
let game = null, clock = null, view = null;
// (1.55.0) The interface tests (uitest.html) open this page in a frame with ?uitest: no tour, nothing recorded, and the
// live game, table view and puzzle starter are handed to the test page (window.ctTest, set at the end of this file)
const UITEST = /[?&]uitest\b/.test(location.search);
// What's needed to rebuild the current game exactly: its seed and seats, plus where each turn starts
/** @type {any} */
let setup = null;

function newGame(opts = {}) {
  lobbyOpen = false;
  // (a game started from anywhere, the start menu included, takes the screen)
  $('startMenu').hidden = true;
  if (!opts.replay) rollGameSkin();
  clock?.abort();
  clock = new Clock();
  if (!opts.replay || !setup) {
    setup = {
      seed: opts.seed ?? takeNextSeed() ?? Math.floor(Math.random() * 2 ** 32),
      // A puzzle brings its own seats: you in seat 1, AI opponents in the rest
      puzzle: opts.puzzle || null,
      // Expedition fights bring their own seats ({ name, deck, style, bracket })
      seats: opts.customSeats ? opts.customSeats.map((s, i) => ({ name: s.name, color: allSeats[i].color, style: s.style, deck: s.deck, bracket: s.bracket ?? null }))
        : opts.puzzle ? opts.puzzleDecks.map((deck, i) => ({ name: opts.puzzle.players[i].name || `Player ${i + 1}`, color: allSeats[i].color, style: opts.seatStyles?.[i] || (i === 0 ? 'human' : 'balanced'), deck, bracket: null })) : seats.map((s, i) => {
        // In a match, the deck as sideboarded for this game
        const deck = match?.decks[i] || s.deck;
        // The seat's bracket (or the deck's estimated one) sets how sharply its AI plays; bracket 5 plays cEDH.
        // Outside Commander there are no brackets: the AI plays at full strength
        const bracket = isEdh() ? s.bracket || estimateBracket(deck).bracket : 4;
        // Auto: cEDH for bracket 5, else the style this deck has won most with (learn.js), else a guess from the list
        const style = s.style === 'auto' ? (bracket === 5 ? 'cedh' : learnedStyle(learnAs(deck)) || guessStyle(deck)) : s.style;
        return { name: s.name || 'Player', color: s.color, style, deck, bracket };
      }),
      // The format's rules, and (in a match) who goes first this game
      format: opts.format || (opts.puzzle ? 'commander' : formatKey),
      firstPlayer: opts.firstPlayer ?? null,
      // (Round 12, opening12.js) the opening deal and the d20 turn-order roll; a loaded replay brings its own (older
      // ones: none), puzzles and set-piece fights never use them
      start12: opts.loadedReplay || opts.start12 !== undefined ? cleanStart(opts.start12) : opts.puzzle || opts.customSeats ? null : cleanStart(prefs.start12),
      // The engine's rules version (engine.js RULES); a loaded replay brings its own, older ones are version 4
      rules: opts.rules ?? RULES,
      // Kingdoms: the secret roles, dealt from the game's seed (so replays deal the same)
      roles: opts.roles || null,
      // Archenemy and Planechase: the scheme or plane cards (item 160; a loaded replay brings its own)
      planar: opts.planar || (formatOf(opts.format || formatKey).planar && !opts.puzzle ? planarSet : null),
      // Vanguard (rules 54): each seat's avatar, with its text and modifiers (a loaded replay brings its own)
      vanguard: opts.vanguard || (formatOf(opts.format || formatKey).vanguard && !opts.puzzle && !opts.customSeats ? vanguardSet : null),
      // Momir Basic (rules 53): each random creature as it is picked, with its card data (momir.js; a loaded replay
      // brings its own, so it plays the same creatures whatever the card database holds today)
      momir: opts.momir ? { picks: [...opts.momir.picks] } : formatOf(opts.format || formatKey).momir && !opts.puzzle ? { picks: [] } : null,
      // Which game of a best-of-three match this is (1–3), if any
      matchGame: !opts.puzzle && !opts.customSeats && match && !opts.loadedReplay ? match.games.length + 1 : null,
      // Extra starting life per seat, a coach panel (lessons), and what happens after the game
      // (lessons, story and expedition: { html, buttons } for the results screen)
      lifeBonus: opts.lifeBonus || null, coach: opts.coach || null, after: opts.after || null,
      turnStarts: [], total: 0,
      // Your answers, in order, when a seat is yours (so the game can be rebuilt for replays and undo)
      decisions: opts.decisions || [],
      // Online friends' answers, by seat (a loaded replay plays them back with no friend connected)
      remoteDecisions: opts.remoteDecisions || {},
      // "What if" (item 132): seats you took over from a point of the game ({ seat, step }); kept in replays
      takeovers: opts.takeovers || [],
      // (Round 12, item 2114) AI seats a friend took over during the game ({ seat, step }); kept in replays
      joins: opts.joins || [],
      // Deals offered from the chat ({ step, from, to, kind, rounds }), offered again at that step on every rebuild
      chatDeals: opts.chatDeals || [],
      replayOnly: !!opts.remoteDecisions && !opts.resumeOnline,
      // (a resumed online game reopens its room with the same seat keys, so friends' links still work: item 140)
      roomKeys: opts.roomKeys || null,
      // (Round 12, item 2270) seats playing a deck drafted in the Commander Draft just before (for Records; changes nothing in play)
      draft12: [...draftSeats].filter(([i, t]) => seats[i]?.source === t).map(([i]) => i),
      // Each deck's learned card bonuses as they were when the game started (replays use the same)
      learned: opts.learned || null,
      noLearning: !!opts.noLearning,
      loadedReplay: !!opts.loadedReplay,
      // (a loaded replay: what may differ from the original game, shown in the log; replaydata.js)
      replayNotes: opts.replayNotes || [],
    };
    // The decks' card data and Commander Spellbook combos as this game has them, saved in its replay (replaydata.js)
    setup.snapshot = snapshotDecks(setup.seats.map(s => s.deck));
    setup.startedAt = Date.now();
    // Every seat played on this PC (more than one is hotseat: they pass the device between decisions)
    if (!setup.roles && formatOf(setup.format).roles) setup.roles = dealRoles(setup.seats.length, makeRng((setup.seed ^ 0x6b696e67) >>> 0));
    // AI look-ahead (lookahead.js), per seat and kept with the game, so replays play the same (older replays: off)
    const strength = !opts.loadedReplay && !opts.puzzle ? levelSetup(prefs.aiStrength) : null;
    setup.strength = opts.loadedReplay ? opts.strength || null : strength ? levelOf(prefs.aiStrength) : null;
    // (each seat's noise is kept with the game too, so a replay plays the same however the bracket is read later)
    setup.seats.forEach((s, i) => {
      s.noise = opts.noise ? opts.noise[i] || 0 : strength ? strength.noise : BRACKET_NOISE[s.bracket] || 0;
      s.handicap = opts.handicap ? opts.handicap[i] || 0 : strength?.handicap || 0;
      // (what the pilot notices, aiskill.js; by bracket: casual brackets overlook more. Older replays and puzzles have none)
      s.skill = opts.loadedReplay ? cleanSkill(opts.skill?.[i]) : opts.puzzle ? null : (strength || levelSetup(s.noise > 0.3 ? 'easy' : s.noise > 0.1 ? 'normal' : 'hard'))?.skill || null;
      s.lookahead = opts.lookahead ? !!opts.lookahead[i] : !opts.loadedReplay && !opts.puzzle && (strength ? strength.lookahead : prefs.lookahead !== false && wantsLookahead(s.style, s.noise));
    });
    setup.humans = setup.seats.map((s, i) => (s.style === 'human' ? i : -1)).filter(i => i >= 0);
    setup.human = setup.humans[0] ?? -1;
    setup.remote = setup.seats.map((s, i) => (s.style === 'remote' ? i : -1)).filter(i => i >= 0);
    // Ranked (progress.js ladder): exactly one seat played by you, no friends, not a puzzle or a loaded replay
    setup.ranked = !!prefs.ranked && !isHouse(setup.format) && !setup.roles && setup.humans.length === 1 && !setup.remote.length && !setup.puzzle && !setup.loadedReplay && !opts.customSeats;
    // (a seat keeps its rival tag only while it still holds that rival's deck)
    setup.rivalKeys = opts.puzzle || opts.customSeats ? [] : seats.map(s => (s.rivalKey && s.source === s.rivalSource ? s.rivalKey : null));
    // The stops a game started with (a loaded replay brings its own; older replays had none)
    setup.stopOpts = opts.stopOpts || (opts.loadedReplay ? { stops: {}, full: false, orderTriggers: false } : stopOpts());
  }
  const hotseat = setup.humans.length > 1;
  humanUI.seat = null;
  remoteUIs.forEach(u => u.cancel());
  humanUI.onRecord = noteAnswer;
  // (a loop stopped by hand writes where it stopped into its recorded answer: save that too)
  humanUI.onAmend = autosave;
  // (item 2114) a seat a friend joins mid-game has a friend's connection from the start (its answers are recorded
  // from the step they joined), but the AI plays it until then
  const joinSeats = new Set([...(setup.joins || []).map(j => j.seat), ...(setup.joinWanted != null ? [setup.joinWanted] : [])]);
  remoteUIs = new Map([...new Set([...setup.remote, ...joinSeats])].map(i => {
    const u = new RemoteUI(room, i, prefs.decisionTime || 120, setup.replayOnly ? 'off' : prefs.turnClock || 'off', prefs.dropPolicy || 'ai');
    u.setRecord(setup.remoteDecisions[i] ||= [], setup.replayOnly);
    u.onRecord = noteAnswer;
    return [i, u];
  }));
  const gameSeats = setup.seats.map((s, i) => ({
    playerName: s.name, deckName: s.deck.deckName, color: s.color, commanders: s.deck.commanders, learnAs: learnAs(s.deck), cards: s.deck.cards, companion: s.deck.companion || null, attractions: s.deck.attractions || null,
    agent: setup.humans.includes(i) ? withCoach(new HumanAgent(guessStyle(s.deck), hotseat ? new SeatUI(humanUI, i, setup.seats.map(x => x.name)) : humanUI, setup.stopOpts))
      : remoteUIs.has(i) && !joinSeats.has(i) ? new HumanAgent(guessStyle(s.deck), remoteUIs.get(i), { orderTriggers: setup.stopOpts.orderTriggers })
      : giveSkill(new Agent(s.style, { noise: s.noise ?? (BRACKET_NOISE[s.bracket] || 0), lookahead: s.lookahead }), s),
  }));
  game = new Game(gameSeats, clock, { seed: setup.seed, learned: setup.learned, noLearning: setup.noLearning || !!setup.puzzle, puzzle: setup.puzzle, format: setup.format, firstPlayer: setup.firstPlayer, start12: setup.start12, lifeBonus: setup.lifeBonus, roles: setup.roles, rules: setup.rules, planar: setup.planar, vanguard: setup.vanguard, ...(setup.momir ? { momir: { picks: setup.momir.picks, source: MOMIR_SOURCE } } : {}), spellbook: tableSpellbook(setup.seats.map(s => s.deck)) });
  setup.learned ||= game.players.map(p => p.learned);
  // (item 109: what the AI remembers about the people at the table)
  for (const p of game.players) {
    const per = p.learned?.['#person'];
    const pct = x => (x == null ? '?' : `${Math.round(x * 100)}%`);
    if (per) game.log(`The AI remembers how ${esc(p.name)} plays (${per.games} games): holds mana up on ${pct(per.hold)} of turns, uses it ${pct(per.use)} of the time, counters with it ${pct(per.counter)}; ${pct(per.chump)} of blocks are chump blocks`, { kind: 'minor' });
  }
  if (levelNow(setup.strength)) game.log(`AI strength: ${levelNow(setup.strength)?.label}${levelNow(setup.strength)?.lookahead ? ' (looks ahead)' : ''}`, { kind: 'minor' });
  // The coach panel (lessons) shows beside the table while the game runs
  $('coach').innerHTML = setup.coach || '';
  $('coach').hidden = !setup.coach;
  game.chat = chatLog;
  game.players.forEach((p, i) => { p.art = deckArt(setup.seats[i].deck); if (setup.humans.includes(i) && avatarUrl()) p.avatar = avatarUrl(); });
  // (Round 12, items 2169 and 2202) the holo finish your decks have earned, on their commanders (looks only)
  game.players.forEach((p, i) => { if (!setup.humans.includes(i)) return; const k = deckKey(learnAs(setup.seats[i].deck)); p.finish12 = finishFor(prefs.finishes?.[k], mastery(learnAs(setup.seats[i].deck)).level + eventLevels14(k)); p.finishCard14 = prefs.finishCard14?.[k] || ''; });
  // (Round 12, item 2348) each of your decks' level at the start, for the rank-up line afterwards
  setup.rank14 = setup.human >= 0 && setup.seats[setup.human]?.deck ? { before: mastery(learnAs(setup.seats[setup.human].deck)).level, deck: setup.seats[setup.human].deck.deckName } : null;
  view = new TableView(game, els);
  // (Round 12, fourth study) table extras: looks and help only
  onGame14({
    game, view, setup, level: myLevel14(), sigil: prefs.sigil14 || 'none',
    deckLooks: i => { if (!setup.humans.includes(i) || !setup.seats[i]?.deck) return {}; const k = deckKey(learnAs(setup.seats[i].deck)); const b = prefs.deckBacks14?.[k] ? backById(prefs.deckBacks14[k]) : null; return { back: b && unlocked(b, { ...cosmeticCtx(), level: myLevel14() }) ? b.css : '', playmat: prefs.deckMats14?.[k] || '' }; },
    isAI: i => !setup.humans.includes(i) && !setup.remote.includes(i) && !(setup.joins || []).some(j => j.seat === i),
    isAway: i => setup.remote.includes(i) && !!remoteUIs.get(i)?.offline,
  });
  // (item 2173) the decks are shuffled
  if (!opts.replay && !opts.skip) Sound.foley('shuffle');
  // (a loaded replay: what may differ from the original game; logged once the table shows the log)
  for (const n of setup.replayNotes || []) game.log(`Replay: ${esc(n)}`, { kind: 'turn' });
  // (Phase 6) a game played again from its record is compared with the first time at every turn
  if (!setup.puzzle && !setup.customSeats) {
    const marks = setup.marks ||= cleanMarks(opts.marks);
    watchSync(game, marks, opts.replay ? opts.skip || 0 : lastMark(marks), turn => {
      const live = setup.remote.length && !setup.replayOnly;
      game.log(`Turn ${turn} did not play back the way it was saved. ${live ? 'The table goes on from here, and friends see this table.' : 'What follows may differ from the original game.'}`, { kind: 'turn' });
      room.note('sync', null, `Turn ${turn} did not play back the way it was saved`);
      if (live) notice(`Turn ${turn} did not play back the way it was saved. Everyone sees the table as it is on this page.`);
    });
  }
  game.on('turn', () => autosave());
  fillLogSeats();
  // Ranked: no peeking at hands, no AI explanations (they reveal hands), no undo
  const locked = setup.ranked && !setup.progressed;
  for (const id of ['revealHands', 'explainMode']) { if (locked) $(id).checked = false; $(id).disabled = !!locked; }
  view.revealHands = $('revealHands').checked;
  game.explain = $('explainMode').checked;
  view.humanIdx = setup.human;
  humanUI.attach(game, view, setup.decisions);
  remoteUIs.forEach(u => u.attach(game));
  if (opts.untilLive) clock.untilLive = true;
  $('tlUndo').hidden = !(setup.human >= 0) || !!locked;
  $('tlRedo').hidden = $('tlUndo').hidden || !redoStack.length;
  // (conceding: for a seat you play in a game still going; not in a puzzle or a loaded replay)
  $('tlConcede').hidden = !(setup.human >= 0) || !!setup.puzzle || !!setup.loadedReplay;
  if (opts.skip) clock.skip = opts.skip;
  // (a seat taken over becomes yours at the step it was taken over, in this game and every rebuild of it)
  if (setup.chatDeals?.length) {
    const g = game, beat0 = g.beat.bind(g), done = new Set();
    g.beat = async w => {
      for (const d of setup.chatDeals) if (!done.has(d) && g.steps >= d.step) {
        done.add(d);
        g.pendingDeals.push({ from: d.from, to: d.to, kind: d.kind, rounds: d.rounds });
        g.log(`${g.pn(g.players[d.from])} will offer ${g.pn(g.players[d.to])} a ${d.rounds === 0 ? 'rest-of-round' : `${d.rounds}-round`} deal at the start of the next turn`, { kind: 'politics', p: d.from });
      }
      return beat0(w);
    };
  }
  // (item 2114) the friend takes the seat at a beat with nothing on the stack once their page is connected; the step is
  // recorded, and a rebuilt game or a replay switches at that same step
  {
    const g = game, beat0 = g.beat.bind(g), done = new Set();
    const swap = (seat, live) => {
      const s = setup.seats[seat], u = remoteUIs.get(seat);
      if (!u) return;
      g.players[seat].agent = new HumanAgent(guessStyle(s.deck), u, { orderTriggers: setup.stopOpts.orderTriggers });
      u.attach?.(g);
      if (!setup.remote.includes(seat)) setup.remote.push(seat);
      g.log(`A friend takes over ${g.pn(g.players[seat])} from the AI`, { kind: 'turn' });
      if (live) notice(`${s.name}: a friend has the seat now.`);
    };
    g.beat = async w => {
      for (const t of setup.joins || []) if (!done.has(t) && g.steps >= t.step) { done.add(t); swap(t.seat, false); }
      const want = setup.joinWanted;
      if (want != null && !clock.ff && !setup.replayOnly && !g.stack.length && room.seen(want) >= 0 && room.seen(want) <= 12) {
        const t = { seat: want, step: g.steps };
        setup.joins.push(t); done.add(t); setup.joinWanted = null;
        swap(want, true);
        autosave();
      }
      return beat0(w);
    };
  }
  if (setup.takeovers?.length) {
    const g = game, beat0 = g.beat.bind(g), done = new Set();
    g.beat = async w => {
      for (const t of setup.takeovers) if (!done.has(t) && g.steps >= t.step) {
        done.add(t);
        const s = setup.seats[t.seat];
        g.players[t.seat].agent = new HumanAgent(guessStyle(s.deck), humanUI, setup.stopOpts);
        g.players[t.seat].style = 'human';
        if (!setup.humans.includes(t.seat)) setup.humans.push(t.seat);
        setup.human = t.seat;
        if (view) view.humanIdx = t.seat;
        g.log(`You take over ${g.pn(g.players[t.seat])} from here`, { kind: 'minor' });
      }
      return beat0(w);
    };
  }
  if (opts.paused) clock.paused = true;
  // (Round 12, items 2130 to 2134) the turn-order dice, each board's roll until the first round ends, and a banner
  // naming who goes first and why; nothing shows while a game is being rebuilt (undo, rewinds)
  game.on('roll12', r => {
    if (clock.ff) return;
    Sound.foley('dice');
    clock.hold = showDice(r.rounds, game.players.map(p => ({ name: p.name, color: p.color, art: p.avatar || p.art })), { calm: document.body.classList.contains('calm') || !!prefs.lowMotion, deep: table3d.on });
    const last = r.rounds[r.rounds.length - 1] || [];
    for (const rd of r.rounds) for (const x of rd) view?.boards[x.seat]?.el.setAttribute('data-roll', String((last.find(y => y.seat === x.seat) || x).roll));
  });
  // (item 2166) a card's die roll shows the die too (a quick one, only while watching live)
  game.on('dieRoll', d => {
    if (clock.ff || clock.speed >= 4) return;
    const p = game.players[d.p];
    Sound.foley('dice');
    clock.hold = showDice([[{ seat: d.p, roll: d.r }]], game.players.map(q => ({ name: q.name, color: q.color, art: q.avatar || q.art })), { calm: document.body.classList.contains('calm') || !!prefs.lowMotion, quick: true, deep: table3d.on, sides: d.d, title: `${p?.name || 'A player'} rolls a d${d.d}`, sub: `Result: ${d.r}` });
  });
  // (Round 12, item 2167) you're out while the others play on: the table darkens with the reason and the turn, and
  // Leave, Rewind (take back your last decision) or Stay and watch
  let elimShown = false;
  game.on('update', () => {
    if (elimShown || clock.ff || game.over || !(setup.human >= 0)) return;
    const me = game.players[setup.human];
    if (!me?.lost || setup.humans.length > 1) return;
    elimShown = true;
    showElimination(me);
  });
  let bannerShown = false;
  game.on('turn', p => {
    if (!bannerShown && game.turn === 1 && !clock.ff && p) {
      bannerShown = true;
      const why = game.turnRoll12 ? `Highest roll on the d20 (${game.turnRoll12.rounds.at(-1)?.find(x => x.seat === p.idx)?.roll})` : setup.matchGame > 1 && setup.firstPlayer != null ? 'Chosen by the loser of the last game' : game.kingdoms ? 'The King goes first' : 'Picked at random';
      setTimeout(() => firstBanner(p.name, p.color, why), 150);
    }
    if (game.round >= 2) view?.boards.forEach(b => b.el.removeAttribute('data-roll'));
    // Turn clock: a friend's bank fills up at the start of each of their turns
    remoteUIs.get(p?.idx)?.refill();
    if (!setup.turnStarts.includes(game.steps)) setup.turnStarts.push(game.steps);
    setup.turnStarts.sort((a, b) => a - b);
    if (clock.untilTurn) { clock.untilTurn = false; clock.setPaused(true); syncPlay(); }
  });
  game.on('over', () => {
    setup.total = game.steps;
    // Each game teaches the decks once (not again when it's replayed or rewound)
    // (the interface tests' games, uitest.html, are never recorded)
    if (!setup.recorded && !setup.loadedReplay && !UITEST) { setup.recorded = true;
      // (Phase 9: a lesson or a puzzle board is not a game: it teaches the decks nothing and is not in your statistics)
      if (!setup.puzzle || setup.puzzle.fullGame) {
        recordGame(game);
        recordHistory(gameEntry(game, setup, { secs: (Date.now() - (setup.startedAt || Date.now())) / 1000 }));
      }
      if (setup.humans.length) { const fresh = checkAchievements(); if (fresh.length) setup.achieved = fresh; }
    }
    // A match game counts once (rewinding and replaying it doesn't add another result)
    if (setup.matchGame && match && match.games.length === setup.matchGame - 1) {
      const w = game.winner ? game.winner.idx : null;
      match.games.push({ winner: w, seed: setup.seed, firstPlayer: setup.firstPlayer, revealed: game.players.map((p, i) => revealedCards(game, i).cards) });
      if (w != null) match.wins[w]++;
    }
    // Limited league (item 166): counted once, when the match (or a single game) is decided
    if (!setup.leagueDone && leagueMatch() && (!setup.matchGame || !match || matchOver(match))) {
      setup.leagueDone = true;
      const won = setup.matchGame && match ? match.wins[0] > match.wins[1] : game.winner === game.players[0];
      setup.leagueResult = recordLeague(won);
      checkBadges();
    }
    // Your progress (ladder, challenges, badges, rival records): once per game, when you played a seat
    if (!setup.progressed && !setup.loadedReplay && !setup.puzzle && setup.humans.length === 1 && !setup.remote.length) {
      setup.progressed = true;
      setup.progressNote = recordProgress(game);
    }
    if (setup.achieved) { (setup.progressNote ||= { lines: [] }).lines.push(...setup.achieved.map(n => `🏅 Achievement: <b>${esc(n)}</b>`)); setup.achieved = null; }
    clock.untilEnd = false;
    // (the 3D table shows the last blow and the ending first)
    setTimeout(showResults, clock.ff ? 0 : table3d.on && !motionOff() ? 3400 : 1200);
  });
  $('btnPlay').disabled = false;
  $('btnStep').disabled = false;
  syncPlay();
  $('timeline').hidden = false;
  $('tlInvite').textContent = setup.remote.length && !setup.replayOnly ? 'Invite' : 'Spectators';
  const live = setup.remote.length && !setup.replayOnly;
  // Keep friends' and spectators' view of the table up to date while a room is open
  const g = game;
  let timer = null;
  const push = () => { timer = null; if (game === g && room.code) { const ai14 = setup.seats.map((x, k) => k).filter(k => !setup.humans.includes(k) && !setup.remote.includes(k) && !(setup.joins || []).some(j => j.seat === k) && !g.players[k].lost); for (const i of room.seats) if (i !== -2) room.state(i, { ...snapshot(g, i), ver14: hostVer14, ai14 }); } };
  g.on('update', () => { if (room.code && !timer) timer = after(clock.ff ? 1500 : 350, push); });
  pushView = push;
  if (!live) {
    // No friends' seats: keep a spectators-only room open, otherwise close it
    if (room.code && room.seats.filter(s => s >= 0).length) room.close();
    if (room.code) push();
    game.run();
    return;
  }
  // Friends' seats: open the room (once), then start
  openRoom().then(ok => {
    if (game !== g) return;
    if (!ok) { $('tlLabel').textContent = `Online seats need Spellbook Table.exe (${room.error})`; return; }
    push();
    g.run();
  });
}

// ---------- online seats: friends on your network join from their own browser
// Seat -1 is the spectators' view: every room has one, and a room can be opened just for spectators
const room = new Room();
let remoteUIs = new Map();
let pushView = () => {};
// Streamer view (item 142): every 2 seconds the whole table, every hand included, is kept for the delay and only then
// sent to the streamer link, so it can be shown on a stream without giving the hands away to the players
let streamQ = [];
every(2000, () => {
  if (!room.code || !room.seats.includes(-2) || !game) { streamQ = []; return; }
  const now = Date.now(), delay = (prefs.streamDelay || 60) * 1000;
  streamQ.push({ t: now, g: game, s: JSON.stringify(snapshot(game, -2)) });
  let send = null;
  while (streamQ.length && streamQ[0].t <= now - delay) send = streamQ.shift();
  // (a new game starts the delay again)
  streamQ = streamQ.filter(x => x.g === game);
  if (send && send.g === game) room.state(-2, send.s);
});
async function openRoom(seatList = [...setup.remote, -1, -2]) {
  // (Round 12, item 2115) with spectators off, the room has no watching or streamer links
  if (prefs.noSpectators) seatList = seatList.filter(x => x >= 0);
  const want = seatList.join(',');
  if (room.code && room.seats.join(',') === want) return true;
  const ok = await room.open(seatList, setup?.roomKeys);
  if (ok) showInvite();
  return ok;
}
// (Round 12, third study, items 2244 to 2266) the table you host, as a card: its name, bracket with Low / Mid / High,
// seats with their status, table rules, budget, chat. Sent to friends' lobbies and carried in every join link.
const BUDGET_WORDS = { casual: 'Casual budget', mid: 'Mid budget', collector: 'Collector budget', pauper: 'Pauper', noRL: 'No Reserved List' };
function myTable() {
  const live = !!(game && setup && !setup.replayOnly);
  if (!room.code && !seats.some(s => s.style === 'remote') && !(live && setup.remote.length)) return null;
  const list = live ? setup.seats : seats;
  const powers = seats.map(s => { if (s.deck && !s.lobbySummary) lobbyLook(s); return s.lobbySummary?.power; }).filter(n => Number.isFinite(n));
  const st = room.presence || {};
  return {
    name: prefs.tableName || '', host: list.find(x => x.style === 'human')?.name || '', welcome: prefs.tableWelcome14 || '',
    bracket: +(/** @type {HTMLSelectElement} */ ($('tableBracket')).value) || null, power: powers.length ? Math.round(powers.reduce((a, b) => a + b, 0) / powers.length) : (prefs.tablePower14 ?? null),
    rules: cleanRules(prefs.tableRules).map(k => TABLE_RULES[k].label), budget: BUDGET_WORDS[prefs.budget] || '', strict: !!prefs.strictBracket,
    chat: prefs.tableChat === 'voice' ? 'voice' : 'text', voice: prefs.tableVoice || '',
    started: live, over: !!game?.over, turn: game?.turn || 0, drafting: draftRunning,
    order: live && game.turnRoll12 ? game.players.map((_, k) => game.players[(game.turnRoll12.first + k) % game.players.length].name) : null,
    seats: list.map((x, i) => {
      const p = live ? game.players[i] : null;
      const friend = x.style === 'remote' || (live && (setup.joins || []).some(j => j.seat === i));
      const away = friend && !(st[i]?.seen >= 0);
      return { level: x.style === 'human' ? myLevel14() : null, name: x.name, color: x.color, who: x.style === 'human' ? 'host' : friend ? (away && !live ? 'open' : 'friend') : 'AI',
        commander: (seats[i]?.deck?.commanders || []).map(c => c.name).join(' + '), deck: !!(seats[i]?.deck || seats[i]?.lobbyChoice), lost: !!p?.lost, conceded: !!p?.conceded, lossReason: p?.lossReason || '',
        joinedAt: live && (setup.joins || []).some(j => j.seat === i) ? 1 : null };
    }),
  };
}
function showInvite() {
  { const t = myTable(); room.frag = t ? packTable(t) : ''; }
  const link = (u, label) => `<div class="invite-link"><span class="invite-kind">${label}</span><input class="input" readonly value="${esc(u)}"><button class="btn small" data-copy="${esc(u)}">Copy</button></div>`;
  $('inviteBody').innerHTML = `
    <div class="internet-box">
      ${room.tunnelUrl
        ? `<b>Internet play is on.</b> <span class="muted">Friends anywhere can use the internet links below. The address changes each time Spellbook Table starts.</span>`
        : `<button class="btn primary" id="btnInternet">Play over the internet</button>
           <span class="muted" id="internetStatus">Home-network links work on the same Wi-Fi. For friends anywhere, this starts a free Cloudflare tunnel (no account needed). The first time, Spellbook Table downloads Cloudflare's official tunnel tool (about 60 MB).</span>`}
    </div>
    <div class="conn-check"><button class="btn small" id="btnConnCheck">Check the connection</button> <span id="connCheck" class="muted">Tests each friend address from this PC, and the internet link through Cloudflare.</span></div>
    <details class="net-history"><summary>Connection history</summary><p class="muted">Who joined, dropped out and came back, and answers that didn't count. Kept on this page only, until you close it.</p><ul id="netHistory16"></ul></details>
    ${game && !game.over && setup && !setup.replayOnly && !setup.ranked ? (() => { const ai = setup.seats.map((x, i) => i).filter(i => !setup.humans.includes(i) && !setup.remote.includes(i) && !game.players[i].lost); return ai.length ? `<div class="decision-time"><b>Open an AI seat to a friend</b> <span class="muted">(the AI plays it until their page connects, then they take over; the switch is saved with the game)</span><br>${ai.map(i => `<button class="btn small" data-join12="${i}" style="border-color:${setup.seats[i].color}" ${setup.joinWanted === i ? 'disabled' : ''}>${esc(setup.seats[i].name)}${setup.joinWanted === i ? ' (waiting for them)' : ''}</button>`).join(' ')}</div>` : ''; })() : ''}
    <div class="decision-time table-own"><b>Your table</b>
      <label>Name <input class="input" id="tableName12" maxlength="40" placeholder="${esc((setup?.seats || seats).find(x => x.style === 'human')?.name || 'Your')}'s table" value="${esc(prefs.tableName || '')}"></label>
      <label>Chat <select class="input" id="tableChat12"><option value="text" ${prefs.tableChat !== 'voice' ? 'selected' : ''}>Text in the game</option><option value="voice" ${prefs.tableChat === 'voice' ? 'selected' : ''}>Voice elsewhere</option></select></label>
      <label>Welcome line <input class="input" id="tableWelcome14" maxlength="120" placeholder="Casual, no stax please" value="${esc(prefs.tableWelcome14 || '')}"></label>
      <label><input type="checkbox" id="tableLock14" ${room.closed14 ? 'checked' : ''}> Closed to new friends <span class="muted">(seats nobody has joined get new links, kept hidden; friends already seated stay)</span></label>
      ${prefs.tableChat === 'voice' ? `<label>Voice room link <input class="input" id="tableVoice12" placeholder="https://… (your own voice room)" value="${esc(prefs.tableVoice || '')}"></label>` : ''}
      <span class="muted">${prefs.strictBracket ? 'Strict bracket: decks above it are turned away.' : 'Mismatch OK: decks outside the bracket may sit down.'} The name, bracket and rules travel in each link, so friends can keep it in Find a table.</span>
      ${game && !game.over && setup?.remote.length ? '<button class="btn small" id="btnHandOver" title="Save this game for another person to host: they open the file with Load replay…, and friends rejoin with the same join codes at the new address">Hand the table over…</button>' : ''}</div>
    <label class="decision-time"><input type="checkbox" id="allowSpectators" ${prefs.noSpectators ? '' : 'checked'}> Allow spectators <span class="muted">(watch and streamer links; from the next room)</span></label>
    <label class="decision-time">Time for each decision
      <select id="decisionTime" class="input">${[30, 60, 120, 300, 600].map(s => `<option value="${s}" ${(prefs.decisionTime || 120) === s ? 'selected' : ''}>${s < 120 ? `${s} seconds` : `${s / 60} minutes`}</option>`).join('')}</select>
      <span class="muted">After this, the AI decides for them.</span></label>
    <label class="decision-time">If a friend disconnects
      <select id="dropPolicy" class="input">${Object.entries(DROP_POLICIES).map(([k, c]) => `<option value="${k}" ${(prefs.dropPolicy || 'ai') === k ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select>
      <span class="muted">A dropped connection is not a concession: reopening the same link always rejoins the seat. This is this table's rule, not a Magic rule.</span></label>
    <label class="decision-time">Turn clock
      <select id="turnClock" class="input">${Object.entries(TURN_CLOCKS).map(([k, c]) => `<option value="${k}" ${(prefs.turnClock || 'off') === k ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select>
      <span class="muted">A time bank per friend instead of a time per decision; it runs down while they decide. When it's empty the AI plays for them until their next turn. You can nudge a friend who's thinking. Applies from the next game.</span></label>` + room.links().map(({ seat, urls, internet }) => seat === -2 ? `
    <div class="invite spectators">
      <div class="invite-head"><span class="dot"></span><b>Streamer view</b> <span class="muted">Every hand, shown late so players watching the stream learn nothing. A clean layout for screen capture. Keep this link to yourself.</span></div>
      <label class="decision-time">Delay <select id="streamDelay" class="input">${[30, 60, 120, 180].map(s => `<option value="${s}" ${(prefs.streamDelay || 60) === s ? 'selected' : ''}>${s < 60 ? `${s} seconds` : `${s / 60} minute${s > 60 ? 's' : ''}`}</option>`).join('')}</select></label>
      ${urls.slice(0, 1).map(u => link(u, 'This network')).join('')}
    </div>` : seat < 0 ? `
    <div class="invite spectators">
      <div class="invite-head"><span class="dot"></span><b>Spectators</b> <span class="muted">Anyone with this link can watch. They see the table and every player's card counts, but no hands.</span></div>
      <div class="invite-quick">
        <div class="invite-qr" title="Scan with a phone camera">${qrSvg(internet || urls[0] || '', 2)}</div>
        <div><div class="muted">Watch code</div><div class="join-code">${room.joinCode(-1)}</div></div>
      </div>
      ${internet ? link(internet, 'Internet') : ''}
      ${urls.map(u => link(u, 'Home network')).join('')}
    </div>` : `
    <div class="invite" style="--pc:${(lobbyOpen || tabletopInvite ? seats : setup.seats)[seat].color}">
      <div class="invite-head"><span class="dot"></span><b>${esc((lobbyOpen || tabletopInvite ? seats : setup.seats)[seat].name)}</b> <span class="muted">${esc(lobbyOpen ? (seats[seat].lobbyChoice || 'choosing a deck…') : tabletopInvite ? seats[seat].deck?.deckName || '' : setup.seats[seat].deck.deckName)}</span>
        <span class="invite-status" data-seat="${seat}">Waiting for them to join…</span></div>
      <div class="invite-quick">
        <div class="invite-qr" title="Scan with a phone camera">${qrSvg(internet || urls[0] || '', 3)}</div>
        <div><div class="muted">Join code</div><div class="join-code">${room.joinCode(seat)}</div>
          <div class="muted small">Friends can open <b>${esc((internet || urls[0] || '').replace(/\/play\.html.*/, ''))}</b> and type this code, or scan the QR code.</div></div>
      </div>
      ${internet ? link(internet, 'Internet') : ''}
      ${urls.map(u => link(u, 'Home network')).join('') || (internet ? '' : '<p class="warn">No network address found. Is this PC connected to a network?</p>')}
      ${lobbyOpen ? '' : `<button class="btn small ghost" data-rekey="${seat}" title="Give this seat to someone else: a new link and code; the old ones stop working">New link for someone else</button>`}
    </div>`).join('');
  $('btnConnCheck')?.addEventListener('click', connectionCheck);
  drawHistory16();
  $('streamDelay')?.addEventListener('change', e => { prefs.streamDelay = +(/** @type {HTMLSelectElement} */ (e.target).value) || 60; store('ct.prefs', prefs); streamQ = []; });
  $('btnInternet')?.addEventListener('click', async e => {
    e.target.disabled = true;
    const say = t => { $('internetStatus').textContent = t; };
    try {
      await room.tunnel(st => say({ downloading: 'Downloading Cloudflare\'s tunnel tool (one time only)…', starting: 'Starting the tunnel…' }[st] || 'Working…'));
      showInvite();
    } catch (err) {
      e.target.disabled = false;
      say(`Couldn't start internet play: ${err.message}`);
    }
  });
  // (Round 12, items 2330, 2393, 2399) closed tables hide the links of seats nobody joined; the first-game checklist;
  // each friend's answers so far and their last one
  const st14 = room.presence || {};
  if (room.closed14) document.querySelectorAll('#inviteBody .invite').forEach(box => { const s = box.querySelector('.invite-status'); const k = s?.getAttribute('data-seat'); if (k != null && !(st14[k]?.seen >= 0)) { box.querySelectorAll('.invite-link, .invite-quick').forEach(x => x.remove()); box.insertAdjacentHTML('beforeend', '<p class="muted">Closed to new friends: this seat\'s link is hidden.</p>'); } });
  const friends14 = room.seats.filter(x => x >= 0);
  if (friends14.length) {
    const ck = friendsChecklist({ roomOpen: !!room.code, linkCopied: !!room.copied14, joined: friends14.filter(x => st14[x]?.seen >= 0).length, friends: friends14.length, decks: lobbyOpen ? friends14.filter(x => seats[x]?.lobbyChoice).length : friends14.length, started: !!game && !game.over });
    $('inviteBody').insertAdjacentHTML('afterbegin', `<ol class="check14" aria-label="Playing with friends">${ck.map(c => `<li class="${c.done ? 'done' : ''}">${c.done ? '✔' : '○'} ${esc(c.text)}</li>`).join('')}</ol>`);
    for (const x of friends14) { const u = remoteUIs.get(x); const el = document.querySelector(`.invite-status[data-seat="${x}"]`); if (u && el) el.insertAdjacentHTML('afterend', ` <small class="muted health14">${u.record.length} answer${u.record.length === 1 ? '' : 's'}${lastAnswer14[x] ? `, the last ${Math.round((Date.now() - lastAnswer14[x]) / 1000)} s ago` : ''}</small>`); }
  }
  $('inviteModal').hidden = false;
}
// (item 2397) the host's version, sent with each view so a friend's page can say when it is older
let hostVer14 = '';
fetch('data/whatsnew.json', { cache: 'no-store' }).then(r => r.json()).then(j => { hostVer14 = String(j.version || ''); }).catch(() => {});
let dropAsking14 = false;
async function dropInAsk14(seat, who) {
  if (dropAsking14 || !game || game.over || !setup || setup.humans.includes(seat) || setup.remote.includes(seat)) return;
  dropAsking14 = true;
  const ok = await askUser(`${String(who || 'A spectator').slice(0, 24)} asks to drop in and play ${setup.seats[seat]?.name || `seat ${seat + 1}`} (an AI seat). Open it to them? You send them the seat's link.`, { title: 'Drop in?', confirm: 'Open the seat' });
  dropAsking14 = false;
  if (!ok) { hostSay('The host kept that seat for the AI.'); return; }
  showInvite();
  setTimeout(() => /** @type {HTMLElement | null} */ (document.querySelector(`[data-join12="${seat}"]`))?.click(), 60);
  hostSay(`The host opened ${setup.seats[seat]?.name || 'that seat'}: they'll send you its link.`);
}
/** @type {Record<number, number>} when each friend last answered (item 2399) */
const lastAnswer14 = {};
// Connection check (item 144): can the friends' addresses be reached, and what to fix when they can't. A check from
// this PC can't see the router or another device's firewall, so the advice says what to try for each case.
async function connectionCheck() {
  const out = $('connCheck');
  out.innerHTML = 'Checking…';
  const reach = async (url, ms = 6000) => {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
    try { await fetch(url, { mode: 'no-cors', cache: 'no-store', signal: ctl.signal }); return true; } catch { return false; } finally { clearTimeout(t); }
  };
  const rows = [];
  const add = (ok, what, fix = '') => rows.push(`<div class="cc-row ${ok ? 'ok' : 'bad'}">${ok ? '✔' : '✘'} ${what}${!ok && fix ? `<div class="muted small">${fix}</div>` : ''}</div>`);
  add(await reach('/api/room/status'), 'Spellbook Table is running on this PC', 'Start Spellbook Table again.');
  if (!room.code) add(false, 'No room is open', 'Seat a friend (A friend plays this seat) or press Spectators first.');
  else {
    if (!room.ips.length) add(false, 'No home-network address', 'This PC isn\'t on a network: connect to Wi-Fi or a cable.');
    for (const ip of room.ips) add(await reach(`http://${ip}:${room.port}/play.html`), `Friends' port answers at ${ip}:${room.port}`, 'Something on this PC blocks it: allow Spellbook Table (or Python / PowerShell) through Windows Firewall for private networks.');
    if (room.ips.length) rows.push('<div class="muted small">If friends on the same Wi-Fi still can\'t open the link: check the network is set to Private in Windows, that their device isn\'t on a guest network (guest Wi-Fi keeps devices apart), and try the link on your own phone.</div>');
    if (room.tunnelUrl) add(await reach(`${room.tunnelUrl}/play.html`, 12000), 'The internet link works through Cloudflare', 'The tunnel is down: close this window and press Play over the internet again (the address changes). A school or work network may block it.');
    else rows.push('<div class="muted small">Internet play is off. For friends elsewhere, press Play over the internet: no router setup needed.</div>');
    const seenRows = room.seats.filter(s => s >= 0).map(s => { const n = room.seen(s); return `${esc((setup?.seats || seats)[s]?.name || `Seat ${s + 1}`)}: ${n < 0 ? 'hasn\'t joined' : n > 12 ? `last seen ${n} s ago` : 'connected'}`; });
    if (seenRows.length) rows.push(`<div class="muted small">${seenRows.join(' · ')}</div>`);
  }
  out.innerHTML = rows.join('');
}
$('inviteBody').addEventListener('click', async e => {
  // Hand a seat to someone else (item 141): new key; the game goes on, the AI plays the seat until they join
  const rk = e.target.closest('[data-rekey]');
  if (rk) {
    const s = +rk.dataset.rekey;
    if (!await askUser('Give this seat a new link? The old link and code stop working, and whoever opens the new one plays this seat.', { title: 'A new link for this seat', confirm: 'New link' })) return;
    try {
      await room.rekey(s);
      const name = (tabletopInvite ? seats : setup?.seats)?.[s]?.name || `Seat ${s + 1}`;
      game?.log(`${name}'s seat has a new link; the AI plays it until someone joins`, { kind: 'minor' });
      autosave();
      showInvite();
    } catch (err) { notice(`Couldn't change the link: ${err.message}`, { tone: 'bad' }); }
    return;
  }
  const b = e.target.closest('[data-copy]');
  if (!b) return;
  room.copied14 = true;
  navigator.clipboard?.writeText(b.dataset.copy).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1500); }).catch(() => b.previousElementSibling.select());
});
// (Round 12, item 2114) open an AI seat to a friend during the game: a link for that seat; they take over when they connect
$('inviteBody').addEventListener('click', async e => {
  const b = /** @type {HTMLElement | null} */ (e.target instanceof Element ? e.target.closest('[data-join12]') : null);
  if (!b || !game || !setup) return;
  const seat = +(b.dataset.join12 ?? -1);
  if (!(seat >= 0) || setup.humans.includes(seat) || setup.remote.includes(seat)) return;
  setup.joinWanted = seat;
  if (!remoteUIs.has(seat)) {
    const u = new RemoteUI(room, seat, prefs.decisionTime || 120, prefs.turnClock || 'off', prefs.dropPolicy || 'ai');
    u.setRecord(setup.remoteDecisions[seat] ||= [], false);
    u.onRecord = noteAnswer;
    u.attach(game);
    remoteUIs.set(seat, u);
  }
  const want = [...new Set([...setup.remote, seat, ...(setup.joins || []).map(j => j.seat)])];
  if (await openRoom([...want, -1, -2])) { pushView(); showInvite(); notice(`Send the link for ${setup.seats[seat].name}. The AI plays that seat until they connect.`); }
  else notice(`Online seats need Spellbook Table.exe (${room.error})`);
});
$('inviteBody').addEventListener('change', async e => {
  if (e.target.id === 'turnClock') { prefs.turnClock = e.target.value; store('ct.prefs', prefs); return; }
  if (e.target.id === 'allowSpectators') { prefs.noSpectators = !e.target.checked; store('ct.prefs', prefs); return; }
  if (e.target.id === 'tableWelcome14') { prefs.tableWelcome14 = String(e.target.value).replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim().slice(0, 120); store('ct.prefs', prefs); lobbyOpen && lobbyState(); return; }
  if (e.target.id === 'tableLock14') {
    room.closed14 = e.target.checked;
    if (room.closed14) { const st = room.presence || {}; for (const x of room.seats.filter(k => k >= 0 && !(st[k]?.seen >= 0))) await room.rekey(x).catch(() => {}); notice('Closed: the seats nobody joined have new, hidden links. Untick it to show them.'); }
    showInvite(); return;
  }
  if (e.target.id === 'tableName12') { prefs.tableName = cleanTableName(e.target.value); store('ct.prefs', prefs); showInvite(); lobbyOpen && lobbyState(); return; }
  if (e.target.id === 'tableChat12') { prefs.tableChat = e.target.value; store('ct.prefs', prefs); showInvite(); lobbyOpen && lobbyState(); return; }
  if (e.target.id === 'tableVoice12') { const v = e.target.value.trim(); prefs.tableVoice = /^https:\/\/[^\s"'<>]{4,200}$/.test(v) ? v : ''; if (v && !prefs.tableVoice) notice('A voice room link has to start with https://', { tone: 'warn' }); store('ct.prefs', prefs); showInvite(); return; }
  if (e.target.id === 'dropPolicy') { prefs.dropPolicy = e.target.value; store('ct.prefs', prefs); remoteUIs.forEach(u => { u.drop = prefs.dropPolicy; }); return; }
  if (e.target.id !== 'decisionTime') return;
  prefs.decisionTime = +e.target.value;
  store('ct.prefs', prefs);
  remoteUIs.forEach(u => { u.timeout = prefs.decisionTime; });
});
$('btnInviteClose').addEventListener('click', () => { $('inviteModal').hidden = true; });
$('inviteBody').addEventListener('click', e => {
  if (!(e.target instanceof Element) || e.target.id !== 'btnHandOver' || !game || !setup) return;
  const keys = Object.fromEntries(setup.remote.map(i => [i, room.keys[i]]));
  download(`table-${stamp()}.json`, JSON.stringify({ ...replayData(), roomKeys: keys, steps: game.steps, handover: true, at: Date.now() }));
  notice('Saved. The new host opens it with Load replay… in Spellbook Table; the game resumes there and friends rejoin with the same join codes at the new host\'s address. Close this game here when they have it.', { ms: 20000 });
});
$('tlInvite').addEventListener('click', async () => {
  if (room.code) return showInvite();
  if (!game) return;
  if (prefs.noSpectators) { $('tlLabel').textContent = 'Spectators are off for this table (Invite window, or the setup screen).'; return; }
  // A game without friends' seats: open a room just for spectators
  if (await openRoom(setup?.remote.length && !setup.replayOnly ? undefined : [-1, -2])) pushView();
  else $('tlLabel').textContent = `Spectator links need Spellbook Table.exe (${room.error})`;
});
// ---------- chat and emotes between everyone at an online table (friends, spectators and you)
const chatLog = [];
function say(seat, name, text) {
  const id = (chatLog[chatLog.length - 1]?.id || 0) + 1;
  chatLog.push({ id, seat, name, text });
  if (chatLog.length > 30) chatLog.shift();
  if (game) {
    game.chat = chatLog;
    game.log(`💬 <b>${esc(name)}</b>: ${esc(text)}`, { kind: 'chat', p: seat >= 0 ? seat : null });
    game.emit('update');
  }
  if (seat >= 0) showBubble(document.querySelector(`#table .board[data-player="${seat}"]`), text);
}
function showBubble(board, text) {
  if (!board) return;
  const r = board.getBoundingClientRect();
  const b = document.createElement('div');
  b.className = 'say-bubble';
  b.textContent = text;
  Object.assign(b.style, { left: `${r.left + r.width / 2}px`, top: `${r.top + 8}px` });
  document.body.append(b);
  setTimeout(() => b.remove(), 3700);
}
function hostSay(text) {
  text = text.trim().slice(0, 200);
  if (!text) return;
  const me = setup?.human >= 0 ? setup.human : -1;
  say(me, me >= 0 ? setup.seats[me].name : 'Host', text);
}
$('chatInput').addEventListener('keydown', e => { if (e.key === 'Enter') { hostSay(e.target.value); e.target.value = ''; } });
// Table talk: offer a deal from the chat. It's put to the other player at the start of the next turn.
// (rules 23: a no-win deal, and a draw offered to the whole table; older games skip them)
const DEAL_KINDS = ['truce', 'gangUp', 'noCounter', 'tribute', 'noWin', 'draw'];
function queueDeal(from, to, kind, rounds = 2) {
  if (!game || !DEAL_KINDS.includes(kind) || from === to || !game.players[from] || !game.players[to]) return;
  rounds = Math.max(0, Math.min(5, Number.isFinite(+rounds) ? +rounds : 2));
  // (studio S-9) players who are out make no deals, and one offer to a player waits at a time (a replay keeps what was offered then)
  if (!game.replayingDeals && (game.over || game.players[from].lost || game.players[to].lost || game.pendingDeals.some(d => d.from === from && d.to === to))) return;
  game.pendingDeals.push({ from, to, kind, rounds });
  // (kept with the game at the step it was offered, so replays and rebuilds offer it again at the same moment: item 139)
  if (!game.replayingDeals) (setup.chatDeals ||= []).push({ step: game.steps, from, to, kind, rounds });
  game.log(`${game.pn(game.players[from])} will offer ${game.pn(game.players[to])} a ${rounds === 0 ? 'rest-of-round' : `${rounds}-round`} deal at the start of the next turn`, { kind: 'politics', p: from });
}
$('btnDealOpen').addEventListener('click', () => {
  const me = setup?.human ?? -1;
  if (!game || me < 0) { hostSay('(Deals need a seat you play)'); return; }
  $('dealTo').innerHTML = game.players.filter(p => p.idx !== me && !p.lost).map(p => `<option value="${p.idx}">${esc(p.name)}</option>`).join('');
  $('dealForm').hidden = !$('dealForm').hidden;
});
$('btnDealSend').addEventListener('click', () => {
  queueDeal(setup.human, +$('dealTo').value, $('dealKind').value, +$('dealRounds').value);
  $('dealForm').hidden = true;
});
$('chatBox').addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b && reactionAllowed()) hostSay(b.dataset.say); });

// ---------- lobby: friends join before the game starts and send their own decks
let lobbyOpen = false, lobbyHere = '';
async function lobbyState() {
  const library = await listDecks().then(l => l.map(d => d.name)).catch(() => []);
  // (Round 12, items 2106 and 2113) the table in one line, and what each loaded deck shows the table (never its cards)
  const table = { line: $('tableLine')?.textContent || '', bracket: +(/** @type {HTMLSelectElement} */ ($('tableBracket')).value) || null, strict: !!prefs.strictBracket };
  for (const s of seats) if (s.deck && !s.lobbySummary) lobbyLook(s);
  const shown = seats.map((s, i) => ({ seat: i, name: s.name, color: s.color, who: s.style === 'remote' ? 'friend' : s.style === 'human' ? 'host' : 'AI', summary: s.lobbySummary || null }));
  { const t = myTable(); if (t) table.card = tableCard(t); room.frag = t ? packTable(t) : ''; }
  for (const i of room.seats) if (i >= 0) room.state(i, { lobby: true, seat: i, name: seats[i].name, color: seats[i].color, library, chosen: seats[i].lobbyChoice || null, host: setup?.seats?.find(s => s.style === 'human')?.name || '', table, seats: shown, fit: seats[i].lobbyFit || null });
}
// (items 2106, 2113) a friend's deck: loaded once, summed up for the table, and checked against its bracket and rules
function tableNow() { return { bracket: +(/** @type {HTMLSelectElement} */ ($('tableBracket')).value) || null, rules: cleanRules(prefs.tableRules) }; }
function lobbyLook(s) {
  if (!s.deck) return;
  s.lobbySummary = tableDeckSummary(s.deck, estimateBracket, cs => combosIn(cs, s.deck.spellbook));
  s.lobbyFit = isEdh() ? fitsTable(s.deck, tableNow(), estimateBracket, cs => combosIn(cs, s.deck.spellbook)) : { fits: true, why: [] };
}
$('btnLobby').addEventListener('click', async () => {
  const friends = seats.map((s, i) => (s.style === 'remote' ? i : -1)).filter(i => i >= 0);
  if (!friends.length) { $('setupStatus').textContent = 'Set at least one seat to "A friend plays this seat (online)" first.'; return; }
  lobbyOpen = true;
  if (!(await openRoom([...friends, -1]))) { lobbyOpen = false; $('setupStatus').textContent = `Online seats need the local server (${room.error})`; return; }
  await lobbyState();
  $('setupStatus').textContent = 'The lobby is open: friends can join now and choose their decks. Click "Load decks & shuffle up" when everyone is ready.';
});
async function lobbyDeck(seat) {
  const text = await (await fetch(`/api/room/deck?seat=${seat}`)).text();
  if (!text) return;
  let source = text, label = 'their own list';
  const m = text.match(/^library:(.+)$/);
  if (m) {
    const d = (await listDecks().catch(() => [])).find(x => x.name === m[1]);
    if (!d) return;
    source = d.text; label = `${d.name} (your library)`;
  }
  Object.assign(seats[seat], { source, deck: null, lobbyChoice: label, lobbySummary: null, lobbyFit: null });
  try {
    await loadSeatDeck(seats[seat], msg => { $('setupStatus').textContent = msg; });
    lobbyLook(seats[seat]);
    if (prefs.strictBracket && seats[seat].lobbyFit && !seats[seat].lobbyFit.fits) {
      const why = seats[seat].lobbyFit.why.join(', ');
      Object.assign(seats[seat], { source: '', deck: null, lobbyChoice: `not this deck (${why})` });
      $('setupStatus').textContent = `${seats[seat].name}'s deck doesn't fit this table: ${why}.`;
      persist(); if (!$('setup').hidden) renderSeats();
      await lobbyState();
      return;
    }
  } catch (e) { seats[seat].lobbyFit = { fits: false, why: [`couldn't load it: ${e.message}`] }; }
  persist();
  if (!$('setup').hidden) renderSeats();
  $('setupStatus').textContent = `${seats[seat].name} chose ${label}.`;
  await lobbyState();
  if (!$('inviteModal').hidden) showInvite();
}

const hereOnce = new Set();
// (Phase 6) the connection history in the Invite window
function drawHistory16() {
  const box = $('netHistory16');
  if (!box) return;
  const who = s => (s == null ? '' : `<b>${esc((lobbyOpen || tabletopInvite || !setup ? seats : setup.seats)[s]?.name || `Seat ${s + 1}`)}</b> `);
  const html = room.history.slice(-40).reverse().map(e => `<li><time>${new Date(e.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</time> ${who(e.seat)}${esc(e.text)}${e.n > 1 ? ` <span class="muted">×${e.n}</span>` : ''}</li>`).join('') || '<li class="muted">Nothing yet.</li>';
  if (box.dataset.v !== html) { box.dataset.v = html; box.innerHTML = html; }
}
// Show who has joined, and who has left (the AI plays a disconnected seat until the friend reopens their link)
every(1500, async () => {
  // (also shown when you play a seat yourself, for offering deals)
  $('chatBox').hidden = !(room.code || (game && setup?.human >= 0));
  if (!room.code) return;
  for (const m of await room.chat()) {
    // A friend's deal offer arrives as "/deal <seat> <kind>"
    const deal = m.seat >= 0 && m.text.match(/^\/deal (\d) (\w+)(?: (\d))?$/);
    if (deal) { queueDeal(m.seat, +deal[1], deal[2], deal[3] ?? 2); continue; }
    // A friend concedes from their own page (the server knows the seat by its key: nobody can concede for another seat)
    if (m.seat >= 0 && m.text === '/concede') { remoteUIs.get(m.seat)?.concede(); continue; }
    // (Round 12, item 2261) a friend leaves the table: the AI keeps their seat from now on (its answers are recorded as theirs)
    if (m.seat >= 0 && m.text === '/leave') { remoteUIs.get(m.seat)?.leave?.(); continue; }
    // (Round 12, item 2364) a spectator asks to drop in to an AI seat: the host decides, and opens it as in the Invite window
    { const dm = m.seat === -1 && m.text.match(/^\/dropin (\d)$/); if (dm) { dropInAsk14(+dm[1], m.name); continue; } }
    if (/^\/dropin\b/.test(m.text)) continue;
    if (/^\/leave\b/.test(m.text)) continue;
    if (/^\/concede\b/.test(m.text)) continue;
    say(m.seat, m.seat >= 0 ? (game?.players[m.seat]?.name || m.name) : `${m.name || 'Spectator'} (watching)`, m.text);
  }
  // (Phase 6) a restarted local server has forgotten the room: open it again with the same links
  const how = await room.heal();
  if (how === 'down') notice('The local server stopped answering. Friends can\'t reach the table until Spellbook Table is started again; this page then opens the room again by itself.');
  if (how === 'reopened') notice('The local server was restarted. The room is open again and friends\' links on your network still work. An internet link has to be made again in the Invite window.');
  if (how === 'taken') { notice('Another Spellbook Table window opened its own online table, so this table\'s links stopped working. Close that one, then open Invite here again.');
    // (the seats keep their keys for then; until then nobody can answer, so the AI plays them)
    if (setup) setup.roomKeys = { ...room.keys };
    remoteUIs.forEach(u => { if (!u.offline) { u.offline = true; u.drop = u.drop === 'wait' ? 'ai' : u.drop; } });
    return;
  }
  const st = room.presence = await room.status();
  room.readRefusals(st);
  for (const [seat, s] of Object.entries(st)) if (s.seen >= 0 && !hereOnce.has(`${room.keys[seat]}`)) { hereOnce.add(`${room.keys[seat]}`); room.note('join', +seat, `Joined${s.name ? ` as ${s.name}` : ''}`); }
  // (item 2114) a seat still waiting for its friend is the AI's: no disconnect rules for it yet
  remoteUIs.forEach(u => { if (u.seat !== setup?.joinWanted) u.presence(); });
  // Lobby: a friend sent a deck
  if (lobbyOpen) for (const [seat, s] of Object.entries(st)) if (s.deck) await lobbyDeck(+seat);
  // (Round 12, item 2249) someone joined or left: the lobby card's seat statuses change
  if (lobbyOpen) { const here = Object.entries(st).map(([k, v]) => `${k}:${v.seen >= 0 && v.seen < 10 ? 1 : 0}`).join(','); if (here !== lobbyHere) { lobbyHere = here; await lobbyState(); } }
  // A friend asked to undo their last decision
  for (const [seat, s] of Object.entries(st)) {
    if (!(s.undo >= 0) || $('undoAsk').dataset.seat === seat) continue;
    $('undoAsk').dataset.seat = seat;
    $('undoAskText').textContent = `${setup?.seats[seat]?.name || `Seat ${+seat + 1}`} asks to take back their last decision.`;
    $('undoAsk').hidden = false;
  }
  if ($('inviteModal').hidden) return;
  drawHistory16();
  for (const [seat, s] of Object.entries(st)) {
    const el = document.querySelector(`.invite-status[data-seat="${seat}"]`);
    if (!el) continue;
    el.textContent = s.seen < 0 ? 'Waiting for them to join…' : s.seen < 10 ? `Connected${s.name ? ` as ${s.name}` : ''}` : `Left ${s.seen}s ago. They can rejoin with the same link`;
    el.classList.toggle('ok', s.seen >= 0 && s.seen < 10);
  }
});

// Redraw when the window changes size (combat arrows follow the cards)
addEventListener('resize', () => view?.schedule());

function syncPlay() { $('btnPlay').textContent = clock?.paused ? 'Resume' : 'Pause'; }
function togglePlay() {
  if (!game) return;
  clock.setPaused(!clock.paused);
  syncPlay();
}

// ---------- timeline: replays are the same game re-simulated from its seed
// (with your answers and online friends' answers played back)
// "What if": pick an AI seat; the game is rebuilt to this step and that seat is yours from here on
$('tlTakeover').addEventListener('click', () => {
  const m = $('tlTakeoverMenu');
  if (!m.hidden) { m.hidden = true; return; }
  if (!game || !canRewind() || setup.humans.length || setup.remote.length) { m.innerHTML = '<small class="muted">Only in a game of AI seats (watch one, or load a replay).</small>'; m.hidden = false; return; }
  m.innerHTML = game.players.filter(p => !p.lost).map(p => `<button class="btn small" data-take="${p.idx}" style="border-color:${p.color}">${esc(p.name)}</button>`).join('');
  m.hidden = false;
});
$('tlTakeoverMenu').addEventListener('click', e => {
  const b = e.target.closest('[data-take]');
  if (!b || !game) return;
  $('tlTakeoverMenu').hidden = true;
  const step = game.steps;
  setup.takeovers = [{ seat: +b.dataset.take, step }];
  setup.decisions.length = 0;
  setup.ranked = false;
  newGame({ replay: true, skip: Math.max(0, step), paused: false });
});
function canRewind() {
  // A ranked game can't be rewound until it's over (then it's only watched again)
  return !!setup && !(setup.ranked && !setup.progressed && game && !game.over);
}
function jumpTo(step) {
  if (!canRewind()) return;
  $('results').hidden = true;
  // Forward in the running game: skip ahead (the beat it's waiting on counts as one), stopping where a rebuilt game would
  if (game && step > game.steps && !game.over) { clock.skip = step - game.steps + 1; clock.setPaused(true); syncPlay(); return; }
  newGame({ replay: true, skip: Math.max(0, step), paused: true });
}
$('tlStart').addEventListener('click', () => jumpTo(0));
$('tlPrev').addEventListener('click', () => {
  const prev = [...setup.turnStarts].reverse().find(s => s < game.steps - 2);
  jumpTo(prev ?? 0);
});
$('tlNext').addEventListener('click', () => {
  if (!game || game.over) return;
  const next = setup.turnStarts.find(s => s > game.steps);
  if (next != null) jumpTo(next);
  else { clock.untilTurn = true; clock.wake(); }
});
$('tlEnd').addEventListener('click', () => {
  if (!game || game.over) return;
  clock.untilEnd = true;
  clock.setPaused(false);
  syncPlay();
});
let dragging = false;
const turnOfStep = step => Math.max(1, (setup?.turnStarts || []).filter(x => x <= step).length);
$('tlRange').addEventListener('input', () => { dragging = true; $('tlLabel').textContent = `Jump to turn ${turnOfStep(+$('tlRange').value)} · step ${$('tlRange').value}`; $('tlRange').setAttribute('aria-valuetext', `Step ${$('tlRange').value} of ${$('tlRange').max}`); });
$('tlRange').addEventListener('change', () => { dragging = false; jumpTo(+$('tlRange').value); });
setInterval(() => {
  if (!game || dragging) return;
  const r = $('tlRange');
  r.max = setup.total || Math.max(game.steps, +r.max || 0);
  r.value = game.steps;
  // (a thin mark where each turn starts, drawn as the slider's own background; redrawn only when a turn is added)
  const marks = `${(setup.turnStarts || []).length}/${r.max}`;
  if (r.dataset.marks !== marks) {
    r.dataset.marks = marks;
    const max = +r.max || 1, starts = (setup.turnStarts || []).filter(x => x > 0 && x < max);
    // (too many to tell apart: every second, fifth or tenth turn)
    const every = starts.length > 120 ? 10 : starts.length > 60 ? 5 : starts.length > 30 ? 2 : 1;
    r.style.backgroundImage = starts.filter((_, i) => i % every === 0).map(x => `linear-gradient(var(--line-2), var(--line-2))`).join(', ');
    r.style.backgroundSize = '1px 100%';
    r.style.backgroundRepeat = 'no-repeat';
    // (the thumb's center runs from 7px to width − 7px, so the marks do too)
    r.style.backgroundPosition = starts.filter((_, i) => i % every === 0).map(x => `calc(7px + (100% - 14px) * ${(x / max).toFixed(4)}) 0`).join(', ');
  }
  $('tlLabel').textContent = `Turn ${game.turn} · step ${game.steps}${setup.total ? ` of ${setup.total}` : ''}${clock.ff ? ' · fast-forwarding…' : ''}`;
}, 250);

// ---------- saving and sharing
function download(name, text, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
function replayData() {
  return {
    // (format 7: the replay keeps its own card data, card and reading hashes, Commander Spellbook combos and the
    // built-in combo list's fingerprint, so it never depends on Scryfall or Spellbook answering the same later)
    app: 'spellbook-table', version: REPLAY_FORMAT, seed: setup.seed, decisions: setup.decisions,
    ...(setup.snapshot || {}),
    ...(setup.remote.length || setup.joins?.length ? { remoteDecisions: setup.remoteDecisions } : {}),
    learned: setup.learned,
    // (version 3: the format, and who went first in a best-of-three game)
    format: setup.format || 'commander', ...(setup.firstPlayer != null ? { firstPlayer: setup.firstPlayer } : {}),
    ...(setup.roles ? { roles: setup.roles } : {}),
    ...(setup.start12 ? { start12: setup.start12 } : {}),
    // (version 4: the stops your seats played with, so your recorded answers line up again)
    stopOpts: setup.stopOpts,
    ...(setup.takeovers?.length ? { takeovers: setup.takeovers } : {}),
    ...(setup.joins?.length ? { joins: setup.joins } : {}),
    ...(setup.chatDeals?.length ? { chatDeals: setup.chatDeals } : {}),
    // (version 6: the engine's rules version)
    rules: setup.rules,
    ...(setup.planar ? { planar: setup.planar } : {}),
    ...(setup.vanguard ? { vanguard: setup.vanguard } : {}),
    ...(setup.momir ? { momir: setup.momir } : {}),
    // (version 5: which AI seats looked ahead)
    seats: setup.seats.map(s => ({ name: s.name, color: s.color, style: s.style, deckName: s.deck.deckName, deck: deckText(s.deck), ...(s.lookahead ? { lookahead: true } : {}), ...(s.noise ? { noise: s.noise } : {}), ...(s.handicap ? { handicap: s.handicap } : {}), ...(s.skill ? { skill: s.skill } : {}) })),
    ...(setup.strength ? { strength: setup.strength } : {}),
    // (Phase 6) a fingerprint of the table at each turn: playing the game again checks itself against them (sync16.js)
    ...(setup.marks && game ? { marks: marksUpTo(setup.marks, game.steps) } : {}),
  };
}
$('btnSaveReplay').addEventListener('click', () => {
  if (!setup) return;
  download(`commander-replay-${stamp()}.json`, JSON.stringify(replayData(), null, 1));
});
// Save and resume (item 133): the game in progress is kept in the browser profile (as a replay plus how far it got)
// at every turn and every answer; the start menu offers it back. Not for puzzles, lessons, campaigns or online games.
const AUTOSAVE = 'ct.autosave';
function autosave() {
  if (!setup || !game || setup.puzzle || setup.customSeats || setup.loadedReplay || setup.replayOnly) return;
  if (game.over) { store(AUTOSAVE, null); return; }
  // (online games keep the room's seat keys: resuming reopens the room and friends rejoin with the same links)
  // (the spectators' links too)
  const online = setup.remote.length && room.code ? { roomKeys: Object.fromEntries(room.seats.filter(i => room.keys[i]).map(i => [i, room.keys[i]])) } : {};
  try { store(AUTOSAVE, { ...replayData(), ...online, steps: game.steps, at: Date.now(), turn: game.turn, names: game.players.map(p => p.name) }); } catch { /* full: skip */ }
}
function showResume() {
  const a = store(AUTOSAVE);
  $('smResume').hidden = !a;
  if (a) $('smResumeWhat').textContent = `${(a.names || []).join(', ')} · turn ${a.turn} · ${whenText(a.at)}`;
}
showResume();
$('btnExportLog').addEventListener('click', () => {
  if (!game) return;
  const lines = game.logEntries.map(e => { return `${e.kind === 'turn' ? '\n' : '  '}${plainOf(e.html)}${e.rule ? ` [${e.rule}]` : ''}`; });
  download(`commander-log-${stamp()}.txt`, lines.join('\n').trim(), 'text/plain');
});
$('btnLoadReplay').addEventListener('click', () => $('replayFile').click());
$('replayFile').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try { const data = JSON.parse(await file.text()); await loadReplayData(data, { resume: data?.handover === true && !!data.remoteDecisions }); } catch (err) { $('setupStatus').textContent = `Couldn't load the replay: ${err.message}`; }
});
async function loadReplayData(data, { resume = false } = {}) {
  {
    const rf = data.format && isFormat(data.format) ? data.format : 'commander';
    const shape = replayShapeProblem(data, formatOf(rf).seats);
    if (shape) throw new Error(shape);
    // The replay's format decides the table (Commander replays from earlier versions have none)
    setFormat(rf, { quiet: true });
    match = null;
    // Can it be restored exactly? (replaydata.js) A damaged file or a newer rules version stops here, with the reason
    const check = checkReplay(data);
    if (check.problems.length) throw new Error(`it can't be restored: ${check.problems.join('; ')}.`);
    data.seats.forEach((r, i) => Object.assign(seats[i], { name: r.name, style: r.style === 'human' && !data.decisions ? 'auto' : r.style, source: r.deck, deck: null }));
    persist();
    renderSeats();
    $('setupStatus').textContent = 'Loading the replay\'s decks…';
    // (format 7: the decks are built from the replay's own card data and combos, not today's Scryfall and Spellbook)
    const own = !!data.cards;
    if (own) pinCards(Object.values(data.cards));
    try {
      for (const [i, s] of seats.entries()) await loadSeatDeck(s, msg => seatStatus(i, esc(msg)), own ? data.spellbook[i] || [] : null);
    } finally { if (own) pinCards(null); }
    const notes = [...check.notes];
    if (own) {
      const rep = pinReport();
      if (rep.notSaved.length) notes.push(`${rep.notSaved.length} card${rep.notSaved.length === 1 ? ' was' : 's were'} not in the replay's saved data and came from today's card data: ${rep.notSaved.slice(0, 5).join(', ')}${rep.notSaved.length > 5 ? '…' : ''}.`);
      if (rep.differs.length) notes.push(`Scryfall's data has changed since this game for ${rep.differs.slice(0, 5).join(', ')}${rep.differs.length > 5 ? ` and ${rep.differs.length - 5} more` : ''}; the replay uses the cards as they were.`);
      const changed = readingChanges(data, seats.map(s => s.deck));
      if (changed.length) notes.push(`This version of Spellbook Table reads ${changed.length} card${changed.length === 1 ? '' : 's'} differently from the version that saved the replay (${changed.slice(0, 5).join(', ')}${changed.length > 5 ? '…' : ''}), so the game can play differently from there.`);
    }
    $('setupStatus').textContent = '';
    $('setup').hidden = true;
    newGame({ seed: data.seed, decisions: data.decisions || [], ...(data.remoteDecisions ? { remoteDecisions: data.remoteDecisions } : {}),
      // (replays saved before decks learned have no table, and are played without it)
      ...(data.learned ? { learned: data.learned } : { noLearning: true }), marks: data.marks, loadedReplay: !resume, replayNotes: notes,
      // (resuming: played back quickly to where it was, then paused; your answers run out there and you're asked again)
      ...(resume ? { skip: data.steps || 0, paused: true } : {}),
      ...(resume && data.remoteDecisions ? { resumeOnline: true, roomKeys: data.roomKeys && typeof data.roomKeys === 'object' ? data.roomKeys : null } : {}), lookahead: data.seats.map(s => !!s.lookahead), ...(data.seats.some(s => s.noise != null) || data.rules >= 5 ? { noise: data.seats.map(s => s.noise || 0) } : {}), strength: data.strength || null, handicap: data.seats.map(s => s.handicap || 0), skill: data.seats.map(s => s.skill || null), format: rf, firstPlayer: data.firstPlayer ?? null, start12: cleanStart(data.start12), roles: data.roles || null, rules: data.rules ?? 4, ...(data.planar?.cards ? { planar: data.planar } : {}), ...(checkedAvatars(data.vanguard, data.seats.length) ? { vanguard: checkedAvatars(data.vanguard, data.seats.length) } : {}), ...(Array.isArray(data.momir?.picks) ? { momir: data.momir } : {}), ...(Array.isArray(data.chatDeals) ? { chatDeals: data.chatDeals.filter(d => Number.isInteger(d?.step) && Number.isInteger(d?.from) && Number.isInteger(d?.to) && DEAL_KINDS.includes(d?.kind)).map(d => ({ step: d.step, from: d.from, to: d.to, kind: d.kind, rounds: Math.max(0, Math.min(5, +d.rounds || 0)) })) } : {}), ...(Array.isArray(data.takeovers) ? { takeovers: data.takeovers.filter(t => Number.isInteger(t?.seat) && Number.isInteger(t?.step)) } : {}), ...(Array.isArray(data.joins) ? { joins: data.joins.filter(t => Number.isInteger(t?.seat) && t.seat >= 0 && t.seat < data.seats.length && Number.isInteger(t?.step)) } : {}), ...(data.stopOpts ? { stopOpts: data.stopOpts } : {}) });
  }
}

// Post-game report (item 124): life totals turn by turn, what each player did, the turn that decided it, the biggest hits
function gameReport(g) {
  const log = [...(g.lifeLog || []), { turn: g.turn + 1, life: g.players.map(q => (q.lost ? 0 : q.life)) }];
  if (log.length < 2) return '';
  const W = 520, H = 140, top = Math.max(...log.flatMap(x => x.life), 1);
  const X = i => 30 + (i / (log.length - 1)) * (W - 40), Y = v => H - 18 - (Math.max(0, v) / top) * (H - 30);
  const lines = g.players.map(q => `<polyline fill="none" stroke="${q.color}" stroke-width="2" points="${log.map((x, i) => `${X(i).toFixed(1)},${Y(x.life[q.idx]).toFixed(1)}`).join(' ')}"><title>${esc(q.name)}</title></polyline>`).join('');
  const axis = `<line x1="30" y1="${H - 18}" x2="${W - 10}" y2="${H - 18}" stroke="currentColor" opacity=".3"/><text x="2" y="${Y(top) + 4}" font-size="10" fill="currentColor" opacity=".7">${top}</text><text x="2" y="${H - 14}" font-size="10" fill="currentColor" opacity=".7">0</text><text x="${W - 60}" y="${H - 2}" font-size="10" fill="currentColor" opacity=".7">turn ${log.at(-1).turn - 1}</text>`;
  // The deciding turn: the one where the winner's lead over the others grew the most
  let decide = null;
  const w = g.winner?.idx;
  if (w != null) {
    let best = -Infinity;
    for (let i = 1; i < log.length; i++) {
      const lead = x => x.life[w] - Math.max(...x.life.filter((_, k) => k !== w));
      const d = lead(log[i]) - lead(log[i - 1]);
      if (d > best) { best = d; decide = log[i - 1].turn; }
    }
  }
  const hits = [...(g.bigHits || [])].sort((a, b) => b.n - a.n).slice(0, 3);
  return `<div class="report"><h3>Game report</h3>
    <svg viewBox="0 0 ${W} ${H}" class="life-graph" role="img" aria-label="Life totals by turn">${axis}${lines}</svg>
    <table class="report-table"><tr><th></th><th>Spells</th><th>Cards drawn</th><th>Damage dealt</th><th>Damage taken</th></tr>
    ${g.players.map(q => `<tr><td><span class="dot" style="background:${q.color}"></span>${esc(q.name)}</td><td>${q.stats.spells}</td><td>${q.stats.draws || 0}</td><td>${q.stats.damage}</td><td>${q.stats.taken || 0}</td></tr>`).join('')}</table>
    ${decide != null ? `<p class="muted">The turn that decided it: turn ${decide} (${esc(g.winner.name)}'s lead grew the most).</p>` : ''}
    ${hits.length ? `<p class="muted">Biggest hits: ${hits.map(h => `${esc(h.src)} for ${h.n} to ${esc(g.players[h.to].name)} (turn ${h.turn})`).join('; ')}.</p>` : ''}</div>`;
}
function showResults() {
  autosave();   // (a finished game is no longer offered to resume)
  const ranked = [...game.players].sort((a, b) => (a.place || 9) - (b.place || 9));
  const extras14 = resultsExtras14({ game, view, setup, rank: setup.rank14 && setup.human >= 0 && setup.seats[setup.human]?.deck ? { ...setup.rank14, after: mastery(learnAs(setup.seats[setup.human].deck)).level, rankName: deckRank } : null });
  $('resultsBody').innerHTML = extras14 + `<h2>${game.winners?.length > 1 ? `🏆 ${esc(game.winners.map(w => w.name).join(', '))} win!` : game.winner ? `${esc(game.winner.name)} ${game.winner.name === 'You' ? 'win' : 'wins'}!` : 'Draw'}</h2>` + ranked.map(p => `
    <div class="standing" style="--pc:${p.color}">
      <div class="place">${p.place || '–'}</div>
      <div class="avatar" style="background-image:url('${p.art || ''}')"></div>
      <div class="meta"><b>${esc(p.name)}</b> — ${esc(p.deckName)}<br>
        ${p.lost ? esc(p.lossReason) : `${p.life} life remaining`} · ${p.stats.spells} spells cast · ${p.stats.damage} damage dealt${p.stats.combos ? ` · ${p.stats.combos} combo${p.stats.combos === 1 ? '' : 's'}` : ''}</div>
    </div>`).join('') + `<p class="muted">${game.turn} turn${game.turn === 1 ? '' : 's'} over ${game.round} round${game.round === 1 ? '' : 's'}.</p>` + gameReport(game) + matchSummary()
    + (setup.progressNote?.lines.length ? `<div class="match-box">${setup.progressNote.lines.join('<br>')}</div>` : '')
    + (setup.leagueResult ? `<div class="match-box">Limited league: <b>${setup.leagueResult.wins}–${setup.leagueResult.losses}</b>${setup.leagueResult.over ? (setup.leagueResult.wins >= 7 ? ' 🏆 seven wins: the league is complete.' : ' — three losses end this league. Draft again for a new one.') : ''} · rating ${setup.leagueResult.rating} (${setup.leagueResult.delta >= 0 ? '+' : ''}${setup.leagueResult.delta})${!setup.leagueResult.over ? ' <button class="btn small primary" id="btnLeagueNext">Next league opponent</button>' : ''}</div>` : '');
  // In an unfinished match the next step is the next game, not a rematch
  const more = setup.matchGame && match && !matchOver(match) && match.games.length === setup.matchGame;
  $('btnNextGame').hidden = !more;
  $('btnRematch').hidden = !!more;
  $('btnRotateDecks').hidden = $('btnSameSeed').hidden = !!setup.puzzle || !!setup.customSeats || !!more;
  // (item 2103) lost or drew in a game played here: take back the last decision and play on, as Undo does
  const you = setup.human >= 0 ? game.players[setup.human] : null;
  $('btnTakeBack').hidden = !(you && game.winner !== you && !game.winners?.includes(you) && setup.decisions?.length && !setup.remote?.length && !(setup.ranked && !setup.progressed) && !setup.matchGame && !setup.after);
  $('btnRematch').textContent = setup.matchGame && match ? 'New match' : setup.puzzle ? 'Try again' : 'Rematch';
  // Lessons, story chapters and expedition fights add their own next step
  $('resultsAfter').innerHTML = '';
  if (setup.after && !setup.afterDone) {
    setup.afterDone = true;
    setup.afterResult = setup.after(game);
  }
  const ar = setup.afterResult;
  if (ar) {
    $('resultsAfter').innerHTML = `${ar.html ? `<div class="match-box">${ar.html}</div>` : ''}<div class="after-btns">${(ar.buttons || []).map((b, i) => `<button class="btn ${b.primary ? 'primary' : ''}" data-after="${i}">${esc(b.label)}</button>`).join('')}</div>`;
    $('resultsAfter').querySelectorAll('[data-after]').forEach(b => b.addEventListener('click', () => { $('results').hidden = true; ar.buttons[+b.dataset.after].fn(); }));
    // (an expedition fight can't be replayed for another result)
    if (ar.noRematch) $('btnRematch').hidden = true;
  }
  $('btnLeagueNext')?.addEventListener('click', () => {
    const c = limLadder().current;
    if (!c) return;
    seats[1].source = c.rivals[c.next]; seats[1].deck = null;
    persist(); renderSeats();
    $('results').hidden = true;
    match = null;
    loadAll();
  });
  $('results').hidden = false;
}
// Between games of a match: the loser of the last game chooses who goes first (a drawn game: the same
// player chooses again), then every seat may sideboard. AI seats sideboard against what their opponent
// showed; seats played here get the sideboard window; online friends keep their deck as it is.
async function nextMatchGame() {
  $('results').hidden = true;
  const last = match.games.at(-1);
  const n = setup.seats.length;
  const chooser = last.winner != null ? (last.winner + 1) % n : match.chooser ?? (last.firstPlayer ?? 0);
  match.chooser = chooser;
  let firstPlayer = chooser;
  const shown = i => {
    const seen = new Map();
    for (const gm of match.games) for (let j = 0; j < n; j++) if (j !== i) for (const c of gm.revealed[j] || []) seen.set(c.name, c);
    return [...seen.values()];
  };
  match.swaps = setup.seats.map(() => []);
  for (let i = 0; i < n; i++) {
    const deck = match.decks[i];
    if (setup.humans.includes(i)) {
      const r = await sideboardScreen(i, deck, i === chooser);
      match.decks[i] = r.deck;
      match.swaps[i] = r.swaps;
      if (i === chooser) firstPlayer = r.goFirst ? i : (i + 1) % n;
    } else if (setup.remote.includes(i) && deck.sideboard?.length && remoteUIs.get(i)) {
      // (an online friend sideboards on their own page; no answer or a bad list keeps the deck)
      const r = await remoteUIs.get(i).askSideboard(deck, formatOf(match.format).deck);
      if (r) match.decks[i] = r;
    } else if (!setup.remote.includes(i) && deck.sideboard?.length) {
      const r = aiSideboard(deck, shown(i));
      match.decks[i] = { ...deck, cards: r.cards, sideboard: r.sideboard };
      match.swaps[i] = r.swaps;
    }
  }
  newGame({ firstPlayer, format: match.format });
}

// The sideboard window for a seat played on this PC: click a card to move one copy across
function sideboardScreen(i, deck, choose) {
  const f = formatOf(match.format);
  const name = setup.seats[i].name;
  const start = { cards: deck.cards.map(x => ({ ...x })), sideboard: (deck.sideboard || []).map(x => ({ ...x })) };
  let cur = { cards: start.cards.map(x => ({ ...x })), sideboard: start.sideboard.map(x => ({ ...x })) };
  let goFirst = true;
  const count = list => list.reduce((a, x) => a + x.qty, 0);
  // Moves relative to the start of this window, one copy per entry
  const diff = () => {
    const before = new Map(start.cards.map(x => [x.card.name, x.qty]));
    const after = new Map(cur.cards.map(x => [x.card.name, x.qty]));
    const swaps = [];
    const ins = [], outs = [];
    for (const [nm, q] of after) for (let k = (before.get(nm) || 0); k < q; k++) ins.push(nm);
    for (const [nm, q] of before) for (let k = (after.get(nm) || 0); k < q; k++) outs.push(nm);
    for (let k = 0; k < Math.max(ins.length, outs.length); k++) swaps.push({ in: ins[k] || '—', out: outs[k] || '—' });
    return swaps;
  };
  const move = (from, to, nm) => {
    const a = cur[from].find(x => x.card.name === nm);
    if (!a || a.qty <= 0) return;
    a.qty--;
    const b = cur[to].find(x => x.card.name === nm);
    if (b) b.qty++; else cur[to].push({ card: a.card, qty: 1 });
    cur[from] = cur[from].filter(x => x.qty > 0);
  };
  const sortKey = (a, b) => (Number(/\bland\b/i.test(a.card.typeLine)) - Number(/\bland\b/i.test(b.card.typeLine))) || (a.card.cmc || 0) - (b.card.cmc || 0) || a.card.name.localeCompare(b.card.name);
  const col = (key, title) => `<div class="side-col"><h3>${title} <span class="muted">(${count(cur[key])})</span></h3>
    ${[...cur[key]].sort(sortKey).map(x => `<button class="side-card" data-from="${key}" data-name="${esc(x.card.name)}" title="${esc(x.card.typeLine)}"><span class="side-qty">${x.qty}</span> ${esc(x.card.name)} <span class="muted">${symbolize(esc(x.card.manaCost || ''))}</span></button>`).join('') || '<p class="muted">Empty</p>'}</div>`;
  return new Promise(resolve => {
    const render = () => {
      const opp = match.games.at(-1);
      $('sideTitle').textContent = `${name}: sideboard for game ${match.games.length + 1}`;
      $('sideIntro').innerHTML = `${opp.winner === i ? 'You won the last game.' : opp.winner == null ? 'The last game was a draw.' : 'You lost the last game.'} Click a card to move one copy between your deck and sideboard.`
        + (choose ? `<br><label class="side-choice"><input type="radio" name="sideFirst" value="1" ${goFirst ? 'checked' : ''}> Go first</label> <label class="side-choice"><input type="radio" name="sideFirst" value="0" ${goFirst ? '' : 'checked'}> Draw first (the other player goes first)</label>` : '');
      $('sideBody').innerHTML = col('cards', 'Deck') + col('sideboard', 'Sideboard');
      const main = count(cur.cards);
      const short = main < f.deck;
      $('sideCount').innerHTML = short ? `<span class="warn">Your deck needs at least ${f.deck} cards (it has ${main}).</span>` : `${main} cards in the deck, ${count(cur.sideboard)} in the sideboard${diff().length ? ` · ${esc(swapText(diff()))}` : ''}`;
      $('btnSideDone').disabled = short;
    };
    const onClick = e => {
      const b = e.target.closest('.side-card');
      if (!b) return;
      move(b.dataset.from, b.dataset.from === 'cards' ? 'sideboard' : 'cards', b.dataset.name);
      render();
    };
    const onFirst = e => { if (e.target.name === 'sideFirst') goFirst = e.target.value === '1'; };
    const close = () => {
      $('sideBody').removeEventListener('click', onClick);
      $('sideIntro').removeEventListener('change', onFirst);
      $('btnSideReset').onclick = $('btnSideAi').onclick = $('btnSideDone').onclick = null;
      $('sideModal').hidden = true;
      resolve({ deck: { ...deck, cards: cur.cards, sideboard: cur.sideboard }, swaps: diff(), goFirst });
    };
    $('sideBody').addEventListener('click', onClick);
    $('sideIntro').addEventListener('change', onFirst);
    $('btnSideReset').onclick = () => { cur = { cards: start.cards.map(x => ({ ...x })), sideboard: start.sideboard.map(x => ({ ...x })) }; render(); };
    $('btnSideAi').onclick = () => {
      const seen = new Map();
      for (const gm of match.games) gm.revealed.forEach((list, j) => { if (j !== i) for (const c of list) seen.set(c.name, c); });
      const r = aiSideboard({ cards: start.cards, sideboard: start.sideboard }, [...seen.values()]);
      cur = { cards: r.cards, sideboard: r.sideboard };
      render();
    };
    $('btnSideDone').onclick = close;
    render();
    $('sideModal').hidden = false;
  });
}

function matchSummary() {
  if (!setup.matchGame || !match) return '';
  const names = setup.seats.map(s => s.name);
  const done = matchOver(match);
  const lead = match.wins.indexOf(Math.max(...match.wins));
  const head = done
    ? (match.wins[0] === match.wins[1] ? `<b>Match drawn ${matchScore(match)}</b>` : `<b>${esc(names[lead])} wins the match ${Math.max(...match.wins)}–${Math.min(...match.wins)}</b>`)
    : `<b>Game ${match.games.length} of best of three</b> · match score ${names.map((n, i) => `${esc(n)} ${match.wins[i]}`).join(', ')}`;
  const games = match.games.map((gm, k) => `Game ${k + 1}: ${gm.winner != null ? esc(names[gm.winner]) : 'draw'}${gm.firstPlayer != null ? ` (${esc(names[gm.firstPlayer])} went first)` : ''}`).join(' · ');
  const swaps = match.swaps.map((list, i) => (list.length ? `${esc(names[i])} sideboarded ${esc(swapText(list))}` : '')).filter(Boolean).join('<br>');
  return `<div class="match-box">${head}<br><span class="muted">${games}</span>${swaps ? `<br><span class="muted">${swaps}</span>` : ''}</div>`;
}

// ---------- wiring
$('btnPlay').addEventListener('click', togglePlay);
$('btnStep').addEventListener('click', () => {
  if (!game) return;
  if (!clock.paused) togglePlay();
  clock.step();
});
const SPEED_NAMES = ['Slowest', 'Slow', 'Normal', 'Fast', 'Fastest'];
const sayRange = (el, text) => { el.setAttribute('aria-valuetext', text); el.dataset.tip = text; };
$('speed').addEventListener('input', e => { if (clock) clock.speed = +e.target.value; sayRange(e.target, `Speed: ${SPEED_NAMES[+e.target.value]}`); });
sayRange($('speed'), `Speed: ${SPEED_NAMES[+$('speed').value]}`);

// ---------- Display: board background, color-blind-friendly seat colors, larger text, fewer animations
// (Okabe–Ito colors: they stay distinct with the common kinds of color blindness)
const CB_COLORS = ['#E69F00', '#56B4E9', '#F0E442', '#CC79A7', '#009E73', '#D55E00', '#0072B2', '#999999', '#FFFFFF'];
// (the system's "reduce motion" setting turns on Fewer animations until the player chooses otherwise)
if (prefs.calm === undefined && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) prefs.calm = true;
/** @type {MenuScene | null} */ let menuScene = null;
function applyDisplay(initial = false) {
  if (prefs.look_threeQ === 'balanced') prefs.look_threeQ = 'medium'; // (named so before 1.112.0)
  // (Round 12) the table's look and motion (look12.js), and the 3D table (table3d.js)
  applyLook(prefs);
  table3d.pref = look(prefs, 'camera');
  table3d.settings(prefs);
  menuScene?.check();
  document.body.dataset.bg = prefs.bg || 'art';
  document.body.classList.toggle('cb', !!prefs.cb);
  document.body.classList.toggle('big', !!prefs.big);
  document.body.classList.toggle('calm', !!prefs.calm);
  document.body.classList.toggle('less-motion', !!prefs.lessMotion);
  document.body.classList.toggle('log-art', !!prefs.logArt);
  document.body.dataset.reader = prefs.reader || '';
  document.body.classList.toggle('readable', !!prefs.readable);
  // Card size on the table (item 283) and where the hover preview goes (item 292)
  document.body.dataset.cardScale = String((+prefs.cardScale || 100) / 100);
  document.body.dataset.preview = prefs.preview || 'pointer';
  // High contrast and text size (item 128)
  document.body.classList.toggle('contrast', !!prefs.contrast);
  document.documentElement.style.setProperty('--text-scale', prefs.textScale || '1');
  document.body.classList.toggle('text-scaled', !!prefs.textScale);
  // (phase 4) the size of menus, windows and bars; the boards keep theirs, so cards stay where they are clicked
  document.documentElement.style.setProperty('--ui', prefs.uiScale || '1');
  document.body.classList.toggle('ui-scaled', !!prefs.uiScale);
  const colors = prefs.cb ? CB_COLORS : SEAT_COLORS;
  allSeats.forEach((s, i) => { s.color = colors[i]; });
  // A game in progress switches colors too (boards, log and arrows read the player's color)
  if (game) {
    game.players.forEach((p, i) => { p.color = colors[i]; view?.boards[i]?.el.style.setProperty('--pc', colors[i]); });
    if (setup) setup.seats.forEach((s, i) => { s.color = colors[i]; });
    view?.render();
  }
  // Card back for every face-down card (cosmetics.js); a locked choice falls back to the first one
  const ctx = cosmeticCtx();
  const back = backById(prefs.back), sb = !prefs.back && skinBack(document.documentElement.dataset.skin);
  document.body.style.setProperty('--card-back', sb ? sb.css : unlocked(back, ctx) ? back.css : BACKS[0].css);
  if (!initial && !$('setup').hidden) renderSeats();
}
// What has been unlocked: badges, games you played, your best deck mastery level
function cosmeticCtx() {
  const lv = Object.keys(store('ct.learn') || {}).reduce((m, k) => Math.max(m, mastery(k.split(' + ').map(name => ({ name }))).level), 1);
  // ('ct.history' spelled out: this runs at startup, before HISTORY is declared)
  // (Round 12, item 2343) your level and the ranks your decks reached, for sleeves
  const ranks = [...new Set(Object.keys(store('ct.learn') || {}).filter(k => !k.startsWith('#')).map(k => deckRank(mastery(k.split(' + ').map(name => ({ name }))).level)))];
  return { badges: badges(), games: totals().games, maxMastery: lv, skinGames: prefs.skinGames || {}, level: playerLevel(savedGames(), 0, store('ct.statsOld')).level, ranks };
}
// Your avatar, on every seat you play (otherwise its commander's art)
function avatarUrl() {
  const a = avatarById(prefs.avatar);
  return a.url && unlocked(a, cosmeticCtx()) ? a.url : null;
}
function renderCosmetics() {
  const ctx = cosmeticCtx();
  $('dispAvatars').innerHTML = pickerHtml('avatar', prefs.avatar || 'none', ctx, BADGE_LIST);
  $('dispBacks').innerHTML = pickerHtml('back', prefs.back || 'classic', ctx, BADGE_LIST);
}
$('displayModal').addEventListener('click', e => {
  const b = e.target.closest('.cosm');
  if (!b || b.disabled) return;
  prefs[b.dataset.kind] = b.dataset.id;
  store('ct.prefs', prefs);
  renderCosmetics();
  applyDisplay();
  // (a game in progress shows the new avatar on your boards)
  if (game && view && setup) for (const i of setup.humans) { const av = view.boards[i]?.el.querySelector('.avatar'); if (av) av.style.backgroundImage = `url("${avatarUrl() || deckArt(setup.seats[i].deck)}")`; }
});
$('btnDisplay').addEventListener('click', () => {
  $('dispBg').value = prefs.bg || 'art';
  $('dispTheme').value = prefs.theme || '';
  $('dispSkin').value = prefs.skin === 'random' || SKINS.includes(prefs.skin) ? prefs.skin : '';
  $('dispMenuSkin').value = prefs.menuSkin || '';
  $('dispSeason').checked = !prefs.noSeason;
  $('dispCard').value = String(+prefs.cardScale || 100);
  $('dispCard').setAttribute('aria-valuetext', `${+prefs.cardScale || 100}%`);
  $('dispCardSay').textContent = `${+prefs.cardScale || 100}%`;
  $('dispPreview').value = prefs.preview || 'pointer';
  $('dispCb').checked = !!prefs.cb;
  $('dispBig').checked = !!prefs.big;
  $('dispCalm').checked = !!prefs.calm;
  $('dispLessMotion').checked = !!prefs.lessMotion;
  $('dispLogArt').checked = !!prefs.logArt;
  $('dispReader').value = prefs.reader || '';
  $('dispReadable').checked = !!prefs.readable;
  $('dispContrast').checked = !!prefs.contrast;
  $('dispText').value = prefs.textScale || '';
  $('dispUi').value = prefs.uiScale || '';
  showSettings('general');
  renderCosmetics();
  $('displayModal').hidden = false;
});
$('displayModal').addEventListener('change', () => {
  $('dispCardSay').textContent = `${$('dispCard').value}%`;
  $('dispCard').setAttribute('aria-valuetext', `${$('dispCard').value}%`);
  Object.assign(prefs, { cardScale: +$('dispCard').value, preview: $('dispPreview').value, bg: $('dispBg').value, cb: $('dispCb').checked, big: $('dispBig').checked, calm: $('dispCalm').checked, lessMotion: $('dispLessMotion').checked, logArt: $('dispLogArt').checked, reader: $('dispReader').value, readable: $('dispReadable').checked, contrast: $('dispContrast').checked, textScale: $('dispText').value });
  store('ct.prefs', prefs);
  applyDisplay();
});
$('dispUi').addEventListener('change', () => { prefs.uiScale = $('dispUi').value; if (!prefs.uiScale) delete prefs.uiScale; store('ct.prefs', prefs); applyDisplay(); });
startSettings();
$('btnDisplayClose').addEventListener('click', () => { $('displayModal').hidden = true; });
// (Round 12, items 2136 to 2170) Table and motion: each select and switch is saved and shown at once; the window lets
// the table show through while a game is on (item 2144)
const LOOK_SELECTS = ['view', 'camera', 'motion', 'closeup', 'cardText', 'counters', 'entrance', 'loopPlay', 'res', 'bgGlass', ...Object.keys(LOOK).filter(k => k.startsWith('three'))];
function syncLook() {
  for (const k of LOOK_SELECTS) /** @type {HTMLSelectElement} */ ($('look_' + k)).value = look(prefs, k);
  /** @type {HTMLInputElement} */ ($('look_glow')).checked = look(prefs, 'glow') === 'on';
  /** @type {HTMLInputElement} */ ($('look_depth')).checked = look(prefs, 'depth') === 'on';
  /** @type {HTMLInputElement} */ ($('lookPerf')).checked = !!prefs.perfMode;
  /** @type {HTMLInputElement} */ ($('lookLowMotion')).checked = !!prefs.lowMotion;
  /** @type {HTMLInputElement} */ ($('lookIdBand')).checked = !!prefs.idBand;
  /** @type {HTMLInputElement} */ ($('lookFan')).checked = !!prefs.handFan;
  /** @type {HTMLInputElement} */ ($('lookReminder')).checked = prefs.reminderText !== false;
  const pr = prefs.lookAuto ? 'auto' : presetOf(prefs);
  $('lookPreset').querySelectorAll('[data-preset]').forEach(b => b.setAttribute('aria-pressed', String(/** @type {HTMLElement} */ (b).dataset.preset === pr)));
  $('threeSay').textContent = table3d.status();
  const st = styleOf(prefs); $('threeStyle').querySelectorAll('[data-style]').forEach(b => b.setAttribute('aria-pressed', String(/** @type {HTMLElement} */ (b).dataset.style === st)));
  /** @type {HTMLInputElement} */ ($('dispCaptions')).checked = !!prefs.captions;
  $('lookPresetSay').textContent = pr === 'custom' ? 'Custom: you changed a setting below. Pick a preset to start from it again.' : pr === 'auto' ? `Auto: ${PRESETS[prefs.lookAutoPick || 'balanced']?.label || ''}, from the device check.` : '';
}
$('displayModal').addEventListener('change', e => {
  const t = /** @type {HTMLInputElement} */ (e.target);
  if (t.id.startsWith('look_') && t.tagName === 'SELECT') prefs[t.id] = t.value;
  else if (t.id === 'look_glow' || t.id === 'look_depth') prefs[t.id] = t.checked ? 'on' : 'off';
  else if (t.id === 'lookPerf') prefs.perfMode = t.checked;
  else if (t.id === 'lookLowMotion') prefs.lowMotion = t.checked;
  else if (t.id === 'lookIdBand') prefs.idBand = t.checked;
  else if (t.id === 'lookFan') prefs.handFan = t.checked;
  else if (t.id === 'lookReminder') prefs.reminderText = t.checked;
  else return;
  e.stopPropagation();
  if (PRESET_KEYS.some(k => t.id === 'look_' + k) || t.id === 'lookPerf') prefs.lookAuto = false;
  store('ct.prefs', prefs);
  applyDisplay(true); syncLook(); view?.render();
}, true);
$('lookPreset').addEventListener('click', async e => {
  const b = /** @type {HTMLElement | null} */ (e.target instanceof Element ? e.target.closest('[data-preset]') : null);
  if (!b) return;
  let k = b.dataset.preset || 'balanced';
  prefs.lookAuto = k === 'auto';
  if (k === 'auto') { $('deviceSay').textContent = 'Measuring…'; const r = await measureFps(); $('deviceSay').textContent = r.say; prefs.lookAutoPick = r.suggest; k = r.suggest; }
  applyPreset(prefs, k);
  store('ct.prefs', prefs); applyDisplay(true); syncLook(); view?.render();
});
$('btnDeviceCheck').addEventListener('click', async () => {
  $('deviceSay').textContent = 'Measuring…'; table3d.again(); const r = await measureFps(table3d.on ? 3500 : 1500);
  $('deviceSay').textContent = r.say; $('threeSay').textContent = table3d.status();
});
$('threeStyle').addEventListener('click', e => {
  const b = /** @type {HTMLElement | null} */ (e.target instanceof Element ? e.target.closest('[data-style]') : null); if (!b || !STYLES3[b.dataset.style || '']) return;
  applyStyle(prefs, b.dataset.style || ''); Mixer.soft = !!prefs.sndSoft; /** @type {HTMLInputElement} */ ($('sndSoft')).checked = !!prefs.sndSoft;
  store('ct.prefs', prefs); applyDisplay(true); syncLook();
});
$('dispCaptions').addEventListener('change', e => { prefs.captions = /** @type {HTMLInputElement} */ (e.target).checked; store('ct.prefs', prefs); showCaptions(Sfx, prefs.captions); });
showCaptions(Sfx, !!prefs.captions);
const appVersion = async () => { try { return (await (await fetch('/api/update')).json()).version || ''; } catch { return ''; } };
$('btnGfxReport').addEventListener('click', async () => {
  const text = scrub(graphicsReport(table3d, { version: await appVersion(), agent: navigator.userAgent, look: prefs }));
  try { await navigator.clipboard.writeText(text); $('gfxSay').textContent = 'Copied. Paste it where you want to share it; nothing was sent.'; } catch { download('spellbook-table-graphics.txt', text); $('gfxSay').textContent = 'Saved to your Downloads folder.'; }
});
$('btnDisplay').addEventListener('click', () => { syncLook(); $('displayModal').classList.toggle('see-table', !!game && !game.over && $('setup').hidden); });
installTilt();
watchFrames();
// (item 2138) V switches the board view
function toggleBoardView() { prefs.look_view = look(prefs, 'view') === 'focus' ? 'grid' : 'focus'; store('ct.prefs', prefs); applyLook(prefs); view?.render(); notice(prefs.look_view === 'focus' ? 'Focus view: your board large.' : 'Every board at once.', { ms: 1600 }); }
addEventListener('resize', () => applyLook(prefs));
// Language (i18n.js): the page reloads in the new language (a game in progress is lost, so it asks)
$('dispLang').innerHTML = Object.entries(LANGS).map(([k, n]) => `<option value="${k}" ${(prefs.lang || 'en') === k ? 'selected' : ''}>${n}</option>`).join('');
$('dispLang').addEventListener('change', async e => {
  if (game && !game.over && !await askUser('Changing the language reloads the page and ends the game in progress. Continue?', { title: 'Change the language', confirm: 'Change and reload' })) { e.target.value = prefs.lang || 'en'; return; }
  prefs.lang = e.target.value;
  store('ct.prefs', prefs);
  location.reload();
});
startI18n(prefs.lang || 'en');
applyDisplay(true);
// Budget style for random decks (empty seats and "random")
$('budgetMode').value = prefs.budget || 'any';
$('budgetMode').addEventListener('change', e => {
  prefs.budget = e.target.value;
  store('ct.prefs', prefs);
  seats.forEach(s => { if (/^(random)?$/i.test(s.source.trim())) s.deck = null; });
  if (!$('setup').hidden) renderSeats();
});

// Table rules (item 2102): strategies kept off the table. Random decks are built without them (empty seats and
// "random" are dealt again); a seat whose deck uses them says so. The decks are saved with the game as usual.
function renderTableRules() {
  const on = cleanRules(prefs.tableRules);
  $('tableRulesN').textContent = on.length ? `· ${on.length}` : '';
  $('tableRulesList').innerHTML = '<p class="muted">Keep these off the table:</p>' + RULE_KEYS.map(k => `<label class="tr-item" title="${esc(TABLE_RULES[k].blurb)}"><input type="checkbox" data-tr="${k}" ${on.includes(k) ? 'checked' : ''}> <span><b>${esc(TABLE_RULES[k].label)}</b> <i class="tr-w" title="How much tables tend to mind it (our own rough 0-100 scale)">mind ${TABLE_RULES[k].weight}</i><small class="muted">${glossify(esc(TABLE_RULES[k].blurb), esc)}</small></span></label>`).join('')
    + '<p class="muted tr-note">Random decks are built without these. Chosen decks are only pointed out.</p>';
}
renderTableRules();
$('tableRulesList').addEventListener('change', e => {
  const t = /** @type {HTMLInputElement} */ (e.target);
  if (!t.dataset?.tr) return;
  prefs.tableRules = [...$('tableRulesList').querySelectorAll('[data-tr]:checked')].map(x => /** @type {HTMLElement} */ (x).dataset.tr);
  store('ct.prefs', prefs);
  renderTableRules();
  seats.forEach(s => { if (/^(random)?$/i.test(s.source.trim())) s.deck = null; });
  if (!$('setup').hidden) renderSeats();
});

// Game start (Round 12, items 2104 and 2130): the opening deal and the d20 turn-order roll, saved with each game
function renderStartOpts() {
  const st = cleanStart(prefs.start12) || { deal: 'honest', roll: false };
  $('dealSel').innerHTML = DEAL_KEYS.map(k => `<option value="${k}" ${st.deal === k ? 'selected' : ''} title="${esc(DEALS[k].blurb)}">${esc(DEALS[k].label)}</option>`).join('');
  /** @type {HTMLInputElement} */ ($('rollD20')).checked = st.roll;
}
renderStartOpts();
for (const id of ['dealSel', 'rollD20']) $(id).addEventListener('change', () => {
  prefs.start12 = { deal: /** @type {HTMLSelectElement} */ ($('dealSel')).value, roll: /** @type {HTMLInputElement} */ ($('rollD20')).checked };
  store('ct.prefs', prefs);
});

// (Round 12, item 2193) one in-game menu: the table, players, performance, sound, settings and the keys
function tableMenuHtml() {
  const k = (label, key, act, extra = '') => `<button class="btn ghost" role="menuitem" data-tm="${act}" ${extra}><span>${esc(label)}</span>${key ? `<kbd>${esc(key)}</kbd>` : ''}</button>`;
  const me = game && setup?.human >= 0 ? game.players[setup.human] : null;
  return `<div class="tm-h">Table</div>${k(clock?.paused ? 'Resume' : 'Pause', 'P', 'pause')}${k('Next step', 'N', 'step')}${k('Fast-forward to the next turn', 'F', 'ff')}${k('Pass to the end of the turn', 'E', 'eot')}${k('Show or fold the stack', 'S', 'stack')}${k('Switch the board view', 'V', 'view')}
    <div class="tm-h">Players</div>${me && !me.lost && !game.over ? k('Concede…', '', 'concede') : '<span class="muted tm-note">You are not playing a seat.</span>'}${k('Undo my last decision', 'U', 'undo')}
    <div class="tm-h">Performance</div>${k(`Performance mode: ${prefs.perfMode ? 'on' : 'off'}`, '', 'perf', `aria-checked="${!!prefs.perfMode}"`)}
    <div class="tm-h">Sound</div>${k(`Sound: ${!prefs.sound ? 'muted' : prefs.soundMode === 'simple' ? 'Simple' : 'Full'} (switch)`, '', 'sound')}${k(prefs.sound ? 'Mute' : 'Unmute', 'M', 'mute')}
    <div class="tm-h">Settings</div>${k('Display settings…', '', 'display')}${k('Stops and hold priority…', 'H', 'stops')}${k('All keyboard keys…', '?', 'keys')}`;
}
$('btnTableMenu').addEventListener('click', e => {
  e.stopPropagation();
  const m = $('tableMenu');
  const open = m.hidden;
  if (open) { m.innerHTML = tableMenuHtml(); const r = $('btnTableMenu').getBoundingClientRect(); m.style.top = `${Math.round(r.bottom + 4)}px`; m.style.left = `${Math.round(Math.max(8, Math.min(innerWidth - 320, r.left)))}px`; }
  m.hidden = !open;
  $('btnTableMenu').setAttribute('aria-expanded', String(open));
  if (open) /** @type {HTMLElement | null} */ (m.querySelector('button'))?.focus();
});
document.addEventListener('click', e => { if (!$('tableMenu').hidden && !(e.target instanceof Element && e.target.closest('#tableMenu'))) { $('tableMenu').hidden = true; $('btnTableMenu').setAttribute('aria-expanded', 'false'); } });
$('tableMenu').addEventListener('keydown', e => { if (e.key === 'Escape') { $('tableMenu').hidden = true; $('btnTableMenu').focus(); } });
$('tableMenu').addEventListener('click', e => {
  const b = /** @type {HTMLElement | null} */ (e.target instanceof Element ? e.target.closest('[data-tm]') : null);
  if (!b) return;
  e.stopPropagation();
  $('tableMenu').hidden = true;
  $('btnTableMenu').setAttribute('aria-expanded', 'false');
  const act = b.dataset.tm;
  if (act === 'pause') togglePlay();
  else if (act === 'step') $('btnStep').click();
  else if (act === 'ff') $('tlNext').click();
  else if (act === 'eot') { const x = [...$('abButtons').querySelectorAll('button')].find(y => !y.hidden && /^(Pass to end of turn|End turn)/.test(y.textContent || '')); if (x) x.click(); else notice('Nothing to pass right now.'); }
  else if (act === 'stack') view?.toggleStack();
  else if (act === 'view') toggleBoardView();
  else if (act === 'concede') $('tlConcede').click();
  else if (act === 'undo') undo();
  else if (act === 'perf') { prefs.perfMode = !prefs.perfMode; prefs.lookAuto = false; store('ct.prefs', prefs); applyLook(prefs); view?.render(); notice(`Performance mode ${prefs.perfMode ? 'on' : 'off'}.`, { ms: 1600 }); }
  else if (act === 'sound') $('soundMode').click();
  else if (act === 'mute') setSound(!prefs.sound);
  else if (act === 'display') $('btnDisplay').click();
  else if (act === 'stops') $('btnStops').click();
  else if (act === 'keys') showShortcuts();
});
// (item 2194) Reload keeps your seat: the game is saved, the page reloads, and the start menu resumes it
$('btnReloadKeep').addEventListener('click', () => {
  if (game && !game.over) { autosave(); try { sessionStorage.setItem('ct.reloadResume', '1'); } catch { /* private mode */ } }
  location.reload();
});
// (item 2195) when the page hits an error or stalls for a few seconds, offer to save a problem report (on this PC)
{
  let offered = false;
  const offer = why => {
    if (offered || UITEST) return;
    offered = true;
    notice(`${why} A problem report (this game's replay, the log and recent errors, without personal details) can be saved to share by hand.`, { tone: 'warn', ms: 15000, action: { label: 'Save a problem report', run: () => saveReport() } });
  };
  addEventListener('error', () => setTimeout(() => offer('Something went wrong on this page.'), 0));
  addEventListener('unhandledrejection', () => setTimeout(() => offer('Something went wrong on this page.'), 0));
  try { new PerformanceObserver(list => { if (list.getEntries().some(x => x.duration > 4000)) offer('The page stopped responding for a few seconds.'); }).observe({ type: 'longtask', buffered: false }); } catch { /* not in this browser */ }
}

// ---------- Commander Draft (Round 12, items 2168 and 2196 to 2200; cmddraft.js)
let draftRunning = false;
async function startCommanderDraft() {
  draftRunning = true;
  document.getElementById('cmdDraft')?.remove();
  const el = document.createElement('div');
  el.id = 'cmdDraft';
  el.className = 'modal cd12';
  el.hidden = true;
  el.innerHTML = `<div class="modal-card cd12-card"><div class="cd12-head"><h2>Commander Draft</h2><span id="cdStep" class="muted"></span><button class="btn ghost small" id="cdClose">Leave the draft</button></div><div id="cdMain" class="cd12-main"></div><aside id="cdPanel" class="cd12-panel" hidden></aside></div>`;
  document.body.append(el);
  requestAnimationFrame(() => { el.hidden = false; });
  const q = id => /** @type {HTMLElement} */ (el.querySelector('#' + id));
  let left = false;
  q('cdClose').addEventListener('click', () => { left = true; draftRunning = false; el.hidden = true; setTimeout(() => el.remove(), 0); showMenu(); });
  const main = q('cdMain'), step = q('cdStep'), panel = q('cdPanel');
  const say = t => { main.innerHTML = `<p class="muted cd12-say">${esc(t)}</p>`; };
  const deps = { sf, normalize };
  const avoid = cleanRules(prefs.tableRules);
  const r = draftRng((Date.now() ^ 0x5eed) >>> 0);
  const pic = c => c.imgNormal || c.imgSmall || '';
  // (item 2168) a pack to open: drag across its top, or click it; it tears and the cards come out
  const openPack = (label, sub) => new Promise(res => {
    main.innerHTML = `<div class="pack12-wrap"><p class="muted">Drag across the top to tear it open, or click the pack.</p><div class="pack12" tabindex="0" role="button" aria-label="Open the ${esc(label)}"><div class="pack12-top"></div><b>${esc(label)}</b><small>${esc(sub)}</small></div></div>`;
    const pk = /** @type {HTMLElement} */ (main.querySelector('.pack12'));
    let x0 = null, done = false;
    const tear = () => { if (done) return; done = true; pk.classList.add('torn'); setTimeout(res, document.body.classList.contains('calm') ? 0 : 520); };
    pk.addEventListener('pointerdown', e => { x0 = e.clientX; });
    pk.addEventListener('pointerup', e => { if (x0 != null && Math.abs(e.clientX - x0) > 60) tear(); else tear(); x0 = null; });
    pk.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tear(); } });
    pk.focus();
  });
  try {
    step.textContent = 'The commander pack';
    say('Shuffling the commander pack…');
    const pack = await commanderPack(deps, avoid);
    if (left) return;
    if (pack.length < 4) throw new Error('not enough commanders came back from Scryfall');
    await openPack('Commander pack', 'Six commanders: choose the one your deck is built around');
    if (left) return;
    // (item 2196) choose your commander
    const mine = await new Promise(res => {
      main.innerHTML = `<p>Choose the commander your deck is built around. The other three players take three of the rest.</p><div class="cd12-grid">${pack.map((x, i) => `<button type="button" class="cd12-card-pick deal" style="--d:${i}" data-i="${i}"><img src="${esc(pic(x.card))}" alt="${esc(x.card.name)}"><span>${x.rank ? `<b>${esc(popularity(x.rank))}</b> of Commander cards` : 'New or rarely played'}</span><span class="chips">${x.chips.map(c => `<i>${esc(c)}</i>`).join('')}</span></button>`).join('')}</div>`;
      main.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', () => res(pack[+(/** @type {HTMLElement} */ (b).dataset.i || 0)])));
    });
    if (left) return;
    // (Round 12, items 2267, 2268, 2273) friends in the open lobby draft too, on their own page: each chooses a commander
    // from what's left, then keeps five of every pack; a pick not made in time is the best fit. AI drafters fill the rest.
    const friends = lobbyOpen && room.code ? room.seats.filter(i => i > 0 && i < 4 && seats[i]?.style === 'remote') : [];
    const pickTime = prefs.draftPickTime || 60;
    const rest = pack.filter(x => x !== mine);
    /** @type {any[]} */ const pod = [mine, null, null, null];
    for (const fs of friends) {
      step.textContent = `${seats[fs].name} is choosing a commander`;
      say(`${seats[fs].name} is choosing a commander on their page…`);
      const c = await askDraftPick(room, fs, rest.map(x => x.card), [], 'Commander Draft: choose your commander', pickTime);
      const x = rest.find(y => y.card === c) || [...rest].sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9))[0];
      rest.splice(rest.indexOf(x), 1);
      pod[fs] = x;
      if (left) return;
    }
    for (let i = 1; i < 4; i++) if (!pod[i]) { const x = [...rest].sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9))[0]; rest.splice(rest.indexOf(x), 1); pod[i] = x; }
    step.textContent = 'Your pod';
    main.innerHTML = `<h3>Four commanders, four drafts</h3><p class="muted">Each player now opens ${PACKS} packs made only for their commander.</p><div class="cd12-grid pod">${pod.map((x, i) => `<div class="cd12-card-pick deal" style="--d:${i}"><img src="${esc(pic(x.card))}" alt="${esc(x.card.name)}"><span>${i ? 'AI drafter' : '<b>You</b>'}</span></div>`).join('')}</div><p class="muted cd12-say" id="cdPoolSay">Building the packs…</p>`;
    const states = [];
    for (const x of pod) {
      q('cdPoolSay') && (q('cdPoolSay').textContent = `Building the packs for ${x.card.name}…`);
      const { themes, pool } = await commanderPool(x.card, deps, avoid);
      if (left) return;
      states.push({ cmd: x.card, themes, pool, picks: [], shown: [] });
    }
    // (items 2197 to 2199) thirteen packs: keep five of twelve, with helpers on every card and the deck panel beside
    const me = states[0];
    panel.hidden = false;
    const renderPanel = () => {
      const d = deckPanel(me);
      const top = Math.max(1, ...d.curve);
      panel.innerHTML = `<div class="cd12-me"><img src="${esc(me.cmd.imgSmall || pic(me.cmd))}" alt=""><b>${esc(me.cmd.name)}</b></div>
        <p><b>Picks</b> ${d.picks} of ${d.of}</p>
        <div class="cd12-curve" aria-label="Mana curve">${d.curve.map((n, i) => `<span style="--h:${n / top}" title="${n} at ${i === 7 ? '7+' : i}"><i></i><small>${i === 7 ? '7+' : i}</small></span>`).join('')}</div>
        <h4>Synergies</h4>${d.themes.length ? d.themes.map(t => `<div class="cd12-bar"><span>${esc(t.name)}</span><b>${t.n} / ${SYNERGY_RANGE[0]}–${SYNERGY_RANGE[1]}</b><i style="--v:${Math.min(1, t.n / SYNERGY_RANGE[1])}"></i></div>`).join('') : '<p class="muted">Keep a few cards and your strategy shows here.</p>'}
        <h4>Roles</h4>${d.roles.map(x => `<div class="cd12-bar"><span>${esc(x.label)}</span><b>${x.n} / ${x.want}</b><i style="--v:${Math.min(1, x.n / x.want)}"></i></div>`).join('')}`;
    };
    renderPanel();
    for (let k = 0; k < PACKS; k++) {
      if (left) return;
      // the AI drafters keep their five from their own packs; friends keep theirs on their own page, at the same time
      const friendPicks = [];
      for (const [i, st] of states.entries()) {
        if (i === 0) continue;
        const pk = cmdPack(st, k, r);
        if (!friends.includes(i)) { st.picks.push(...aiKeep(pk, st.cmd, st.picks, st.themes)); continue; }
        friendPicks.push((async () => {
          const left5 = pk.cards.map(x => x.card), kept = [];
          for (let n = 0; n < KEEP && left5.length; n++) {
            const c = await askDraftPick(room, i, left5, [...st.picks, ...kept], `Pack ${k + 1} of ${PACKS} (${pk.theme.name}): keep ${KEEP - n} more`, pickTime);
            const take = c && left5.includes(c) ? c : aiKeep({ cards: left5.map(card => ({ card, rank: pk.cards.find(x => x.card === card)?.rank ?? null })) }, st.cmd, [...st.picks, ...kept], st.themes)[0];
            left5.splice(left5.indexOf(take), 1); kept.push(take);
          }
          st.picks.push(...kept);
        })());
      }
      /** @type {any} */ const pk = cmdPack(me, k, r);
      step.textContent = `Pack ${k + 1} of ${PACKS} · ${pk.theme.name}`;
      await openPack(pk.theme.name, `Pack ${k + 1} of ${PACKS} · ${pk.cards.length} cards for ${me.cmd.name}`);
      if (left) return;
      const kept = await new Promise(res => {
        const chosen = new Set();
        const draw = () => {
          main.innerHTML = `<p>Keep ${KEEP} of these ${pk.cards.length}. Right-click a card (or press and hold) to read it.</p><div class="cd12-grid pack">${pk.cards.map((x, i) => `<button type="button" class="cd12-card-pick deal${chosen.has(i) ? ' on' : ''}" style="--d:${i}" data-i="${i}" aria-pressed="${chosen.has(i)}"><img src="${esc(pic(x.card))}" alt="${esc(x.card.name)}"><span class="cd12-help">${x.rank ? `<b>${esc(popularity(x.rank))}</b> · ` : ''}${esc(roleOf(x.card))} · fit ${fitScore(x.card, me.cmd, me.picks, me.themes)}</span></button>`).join('')}</div>
            <p class="cd12-foot"><span class="muted">${chosen.size} of ${KEEP}</span> <button class="btn" id="cdAuto" title="Keep the five the AI would">Pick for me</button> <button class="btn primary" id="cdKeep" ${chosen.size === Math.min(KEEP, pk.cards.length) ? '' : 'disabled'}>Keep these</button></p>`;
          main.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', () => { const i = +(/** @type {HTMLElement} */ (b).dataset.i || 0); if (chosen.has(i)) chosen.delete(i); else if (chosen.size < KEEP) chosen.add(i); draw(); }));
          main.querySelectorAll('[data-i]').forEach(b => b.addEventListener('contextmenu', e => { e.preventDefault(); const x = pk.cards[+(/** @type {HTMLElement} */ (b).dataset.i || 0)]; notice(`${x.card.name}: ${String(x.card.text || '').slice(0, 260)}`, { ms: 9000 }); }));
          q('cdKeep')?.addEventListener('click', () => res([...chosen].map(i => pk.cards[i].card)));
          q('cdAuto')?.addEventListener('click', () => { const best = aiKeep(pk, me.cmd, me.picks, me.themes); chosen.clear(); best.forEach(c => chosen.add(pk.cards.findIndex(x => x.card === c))); draw(); });
        };
        draw();
      });
      me.picks.push(...kept);
      renderPanel();
      if (friendPicks.length) { say('Waiting for friends to finish this pack…'); await Promise.all(friendPicks); }
    }
    if (left) return;
    // lands: a few of the most played nonbasic lands in each deck's colors, then basics
    step.textContent = 'Building the decks';
    say('Adding lands and seating the pod…');
    const lists = [];
    for (const st of states) {
      const ci = (st.cmd.colorIdentity || []).join('').toLowerCase() || 'c';
      let lands = [];
      if ((st.cmd.colorIdentity || []).length >= 2) lands = await sf('/cards/search?order=edhrec&q=' + encodeURIComponent(`legal:commander game:paper -is:digital id<=${ci} t:land -t:basic`)).then(j => (j.data || []).slice(0, 8).map(c => c.name)).catch(() => []);
      lists.push(finishList(st.cmd, st.picks, lands));
    }
    el.hidden = true; setTimeout(() => el.remove(), 0);
    draftRunning = false;
    setFormat('commander', { quiet: true });
    lists.forEach((text, i) => Object.assign(seats[i], { source: text, deck: null, style: i === 0 ? 'human' : friends.includes(i) ? 'remote' : 'auto', bracket: null }));
    // (item 2274) drafted decks go on the library's Drafts shelf, tagged so Records can count them (item 2270)
    lists.forEach((text, i) => { if (i === 0 || friends.includes(i)) saveDeck(`${states[i].cmd.name.split(',')[0]} draft ${dayText(Date.now())}`.replace(/[\\/:*?"<>|]/g, '-'), withMeta(text, { folder: 'Drafts', tags: ['draft'], colors: '', bracket: null, notes: `Commander Draft${i ? `, drafted by ${seats[i].name}` : ''}` })).catch(() => {}); });
    draftSeats = new Map(lists.map((t, i) => /** @type {[number, string]} */ ([i, t])).filter(([i]) => i === 0 || friends.includes(i)));
    persist();
    $('setup').hidden = false;
    renderSeats();
    $('setupStatus').textContent = 'Commander Draft: your deck is in seat 1 and the AI drafters\' decks in the others. Shuffling up…';
    loadAll();
  } catch (err) {
    draftRunning = false;
    say(`The draft couldn't continue: ${err.message}. Commander Draft asks Scryfall for cards, so it needs to be online.`);
  }
}

const countdownTo = at => countdownTo0(at, new Date(), true);
// (Round 12, item 2276) your level, from the game history and puzzles solved
// (item 2352) every two event-weekend wins with a deck add a level toward its finishes (looks only)
const eventLevels14 = k => Math.floor(((store('ct.eventBonus14') || {})[k] || 0) / 2);
const myLevel14 = () => playerLevel(savedGames(), Object.values(store('ct.daily') || {}).filter(v => v === 'solved').length, store('ct.statsOld')).level;
// (Round 12, item 2275) numbers that roll up like an odometer when they're drawn; still under Fewer animations
function rollNumbers(root) {
  if (document.body.classList.contains("calm") || prefs.lowMotion || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelectorAll('[data-roll]').forEach(el => {
    const to = +(/** @type {HTMLElement} */ (el).dataset.roll || 0);
    if (!Number.isFinite(to) || to <= 0 || to > 99999) return;
    const t0 = performance.now(), dur = Math.min(900, 300 + to * 20);
    el.classList.add('rolling');
    const step = now => { const k = Math.min(1, (now - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - k, 3))); el.textContent = String(v); if (k < 1) requestAnimationFrame(step); else el.classList.remove('rolling'); };
    requestAnimationFrame(step);
  });
}
// (item 2270) which seats played decks drafted in the last Commander Draft (for Records)
/** @type {Map<number, string>} seat → the list drafted for it (a seat still holding that list counts as drafted) */
let draftSeats = new Map();
// (item 2167) the elimination screen
function showElimination(me) {
  document.querySelector('.elim12')?.remove();
  const box = document.createElement('div');
  box.className = 'elim12';
  box.setAttribute('role', 'alertdialog');
  box.setAttribute('aria-labelledby', 'elim12Title');
  const canBack = setup.decisions?.length && !(setup.ranked && !setup.progressed) && !setup.remote?.length;
  box.innerHTML = `<div class="elim12-card"><small>Eliminated</small><h2 id="elim12Title">You have been eliminated</h2>
    <p>Turn ${game.turn} · ${esc(me.lossReason || 'out of the game')}. ${game.alive().length} player${game.alive().length === 1 ? '' : 's'} play on.${canBack ? ' Rewind takes back your last decision and plays on from there.' : ''}</p>
    <div class="elim12-btns"><button class="btn" data-el="leave">Leave game</button>${canBack ? '<button class="btn" data-el="rewind">Rewind</button>' : ''}<button class="btn primary" data-el="watch">Stay and watch</button></div></div>`;
  document.body.append(box);
  /** @type {HTMLElement | null} */ (box.querySelector('[data-el="watch"]'))?.focus();
  box.addEventListener('click', e => {
    const b = /** @type {HTMLElement | null} */ (e.target instanceof Element ? e.target.closest('[data-el]') : null);
    if (!b) return;
    box.remove();
    if (b.dataset.el === 'leave') showMenu();
    else if (b.dataset.el === 'rewind') undo();
  });
}

// (Round 12, items 2116 to 2125) the deck chooser for a seat: your library, then ready decks to explore
async function chooseDeck(i) {
  const lib = await listDecks().catch(() => []);
  /** @type {any[]} */
  const entries = lib.map(d => { const m = deckMeta(d.text); return { id: `lib:${d.name}`, name: d.name, source: d.text, group: 'mine', commander: commandersOf(d.text).join(' + '), colors: m.colors || '', bracket: m.bracket || null, builtFor: m.bracket || null }; });
  if (isEdh()) {
    CEDH_PRESETS.forEach(p => entries.push({ id: `preset:${p.name}`, name: p.name, source: p.list, group: 'explore', commander: p.name, colors: '', bracket: 5, builtFor: 5 }));
    for (const d of (await preconList().catch(() => [])).slice(0, 60)) entries.push({ id: `precon:${d.file}`, name: d.name, source: `precon:${d.file}`, group: 'explore', commander: '', colors: '', bracket: 2, builtFor: 2 });
  }
  openDeckPicker({
    entries, title: `Choose a deck for ${seats[i].name}`, estimateBracket, combosIn,
    table: () => tableNow(),
    load: e => loadDeck(e.source, msg => { $('setupStatus').textContent = msg; }, { format: formatKey }).finally(() => { $('setupStatus').textContent = ''; }),
    onPick: (e, deck) => { Object.assign(seats[i], { source: e.source, deck: null }); persist(); renderSeats(); $('setupStatus').textContent = `${seats[i].name}: ${e.name}.`; void deck; },
    fix: deck => fixToFit(deck, tableNow(), { sf, normalize, estimateBracket }),
    saveCopy: (name, text) => saveDeck(name, text),
  });
}

// (Round 12, items 2108 to 2111, 2113) precons only, rule 0, strict bracket, the table in one line, Quick start
for (const [id, key] of [['preconsOnly', 'preconsOnly'], ['rule0', 'rule0'], ['strictBracket', 'strictBracket']]) {
  /** @type {HTMLInputElement} */ ($(id)).checked = !!prefs[key];
  $(id).addEventListener('change', e => {
    prefs[key] = /** @type {HTMLInputElement} */ (e.target).checked;
    store('ct.prefs', prefs);
    if (key === 'preconsOnly') seats.forEach(s => { if (/^(random)?$/i.test(s.source.trim())) s.deck = null; });
    if (!$('setup').hidden) renderSeats();
  });
}
for (const id of ['dealSel', 'rollD20', 'budgetMode', 'tableBracket']) $(id)?.addEventListener('change', () => renderTableLine());
$('tableRulesList').addEventListener('change', () => renderTableLine());
function renderTableLine() {
  const el = $('tableLine');
  if (!el) return;
  const st = cleanStart(prefs.start12);
  const b = +(/** @type {HTMLSelectElement} */ ($('tableBracket')).value) || null;
  el.textContent = tableLine({ format: fmt().name, bracket: isEdh() ? b : null, budget: prefs.budget && prefs.budget !== 'any' ? ({ noRL: 'no Reserved List', pauper: 'commons and uncommons', casual: 'about $2 a card', mid: 'about $10 a card', collector: 'about $50 a card' })[prefs.budget] || '' : '',
    rules: cleanRules(prefs.tableRules), deal: st && st.deal !== 'honest' ? DEALS[st.deal].label : '', roll: !!st?.roll, players: seats.length, precons: !!prefs.preconsOnly && isEdh(), rule0: !!prefs.rule0 });
}
renderTableLine();
$('btnQuick').addEventListener('click', () => {
  // You keep seat 1's deck (or get a random one); the AI seats get random decks of its bracket
  const mine = seats[0];
  const b = mine.deck && isEdh() ? estimateBracket(mine.deck).bracket : (+(/** @type {HTMLSelectElement} */ ($('tableBracket')).value) || 3);
  mine.style = 'human';
  seats.forEach((s, i) => { if (i) Object.assign(s, { source: 'random', deck: null, bracket: isEdh() ? Math.min(4, b) : null, style: ['human', 'remote'].includes(s.style) ? 'auto' : s.style }); });
  persist(); renderSeats();
  $('setupStatus').textContent = `Quick start: you in seat 1, ${seats.length - 1} AI seats${isEdh() ? ` with random bracket ${Math.min(4, b)} decks` : ''}.`;
  loadAll();
});

// ---------- updates: only when you ask, from an address you choose (see /api/update)
const UPD = { 'X-Spellbook-Table': 'update', 'X-Commander-Table': 'update' };
/** @type {{ host: string, sha256: string } | null} what the last check downloaded (item 203: shown again before Install) */
let updChecked = null;
$('btnUpdates').addEventListener('click', async () => {
  $('updateModal').hidden = false;
  $('btnUpdApply').hidden = true;
  $('updStatus').textContent = '';
  try {
    const r = await fetch('/api/update');
    if (!r.ok) throw new Error(r.status === 404 ? 'Restart Spellbook Table to use updates.' : `HTTP ${r.status}`);
    const j = await r.json();
    $('updVersion').textContent = j.version;
    if (j.url && !$('updUrl').value) $('updUrl').value = j.url;
  } catch (err) { $('updStatus').textContent = err.message; }
});
$('btnUpdClose').addEventListener('click', () => { $('updateModal').hidden = true; });
$('btnUpdCheck').addEventListener('click', async () => {
  const url = $('updUrl').value.trim();
  if (!/^https:\/\//i.test(url)) { $('updStatus').textContent = 'The address must start with https://'; return; }
  $('btnUpdCheck').disabled = true;
  $('btnUpdApply').hidden = true;
  updChecked = null;
  $('updStatus').textContent = 'Downloading…';
  try {
    const r = await fetch('/api/update?step=check', { method: 'POST', headers: UPD, body: url });
    if (!r.ok) throw new Error(await r.text());
    const j = await r.json();
    const same = j.version === j.current;
    // (item 203) Say what was really checked: the zip matches the .sha256 file next to it on the same host, which proves the
    // download is whole, not who made it. The full SHA-256 and the host are shown so the person can compare the checksum
    // with the one in the release notes on the project's release page before Install. (The servers refuse a missing or
    // different checksum, so an answer here always has one.)
    updChecked = { host: j.host || (() => { try { return new URL(url).hostname; } catch { return ''; } })(), sha256: j.sha256 || '' };
    $('updStatus').textContent = `Found version ${j.version} (${j.files} files, ${(j.size / 1048576).toFixed(1)} MB) at ${updChecked.host}. You have ${j.current}.${same ? ' It is the same version; installing only replaces files that differ.' : ''}`
      + ` SHA-256 ${updChecked.sha256}. It matches the checksum file next to it on ${updChecked.host}; that file comes from the same place, so it proves the download arrived whole, not who made it.`
      + ' Before Install, compare this SHA-256 with the one in the release notes on the release page.';
    $('btnUpdApply').hidden = false;
  } catch (err) { $('updStatus').textContent = `Couldn't use that address: ${err.message}`; }
  $('btnUpdCheck').disabled = false;
});
$('btnUpdApply').addEventListener('click', async () => {
  const from = updChecked ? ` It came from ${updChecked.host} with SHA-256 ${updChecked.sha256}: install it only if that is the checksum in the release notes.` : '';
  if (!await askUser(`Replace the game files with the downloaded version? Your data folder stays as it is.${from}`, { title: 'Install the update', confirm: 'Install' })) return;
  $('btnUpdApply').hidden = true;
  $('updStatus').textContent = 'Installing…';
  try {
    const r = await fetch('/api/update?step=apply', { method: 'POST', headers: UPD, body: '' });
    if (!r.ok) throw new Error(await r.text());
    const j = await r.json();
    $('updVersion').textContent = j.version;
    $('updStatus').textContent = j.changed
      ? `Installed: ${j.changed} file${j.changed === 1 ? '' : 's'} updated (the old ones are in ${j.backup}). Close Spellbook Table and start it again to finish.`
      : 'Every file was already up to date.';
  } catch (err) { $('updStatus').textContent = `The update didn't install: ${err.message}`; }
});

// ---------- Stops (human.js): steps to stop at, Full control, trigger order, for seats played on this PC
// (Round 12, item 2179) hold: asked about your own spells and abilities, kept with the game like the other stops
function stopOpts() { return { stops: { ...(prefs.stops || {}) }, full: !!prefs.stopFull, orderTriggers: prefs.stopOrder !== false, ...(prefs.stopHold ? { hold: true } : {}) }; }
// (item 287) the phase track shows the chosen stops as dots, and a click on a step changes its stop
const markStops = () => { $('phaseTrack').dataset.stops = Object.entries(prefs.stops || {}).filter(([, v]) => v).map(([k]) => k).join(' '); };
markStops();
$('phaseTrack').addEventListener('click', e => {
  const b = e.target instanceof Element ? /** @type {HTMLElement | null} */ (e.target.closest('button[data-stop-key]')) : null;
  if (!b) return;
  const key = b.dataset.stopKey, stops = { ...(prefs.stops || {}) };
  // none → your turns → opponents' turns → every turn → none
  const next = ((stops['my' + key] ? 1 : 0) + (stops['opp' + key] ? 2 : 0) + 1) % 4;
  stops['my' + key] = !!(next & 1); stops['opp' + key] = !!(next & 2);
  prefs.stops = stops;
  store('ct.prefs', prefs);
  markStops();
  if (view) view.render();
  const step = { Upkeep: 'Upkeep', Draw: 'Draw step', Combat: 'Beginning of combat', End: 'End step' }[key];
  notice(`${step}: ${['no stop', 'stop on your turns', "stop on opponents' turns", 'stop on every turn'][next]}${game && !game.over ? ', from the next game' : ''}.`, { ms: 2600 });
});
$('btnStops').addEventListener('click', () => {
  $('stopFull').checked = !!prefs.stopFull;
  $('stopHold').checked = !!prefs.stopHold;
  $('stopOrder').checked = prefs.stopOrder !== false;
  document.querySelectorAll('[data-stop]').forEach(c => { c.checked = !!prefs.stops?.[c.dataset.stop]; });
  $('stopsModal').hidden = false;
});
$('stopsModal').addEventListener('change', () => {
  prefs.stopFull = $('stopFull').checked;
  prefs.stopHold = $('stopHold').checked;
  prefs.stopOrder = $('stopOrder').checked;
  prefs.stops = Object.fromEntries([...document.querySelectorAll('[data-stop]')].map(c => [c.dataset.stop, c.checked]));
  store('ct.prefs', prefs);
  markStops();
  if (view) view.render();
  // (from the next game: a game keeps the stops it started with, so undo, rewinds and replays stay exact)
});
$('btnStopsClose').addEventListener('click', () => { $('stopsModal').hidden = true; });

// ---------- progress (progress.js): the ladder, challenges, badges and your record against each rival
const RIVALS = 'ct.rivals';
const rivalKeyOf = (i, s) => setup.rivalKeys?.[i] || deckKey(learnAs(s.deck));
const deckColors = d => [...new Set(d.commanders.length ? d.commanders.flatMap(c => c.colorIdentity || []) : d.cards.filter(c => !/\bland\b/i.test(c.card.typeLine)).flatMap(c => c.card.colors || []))];
function recordProgress(g) {
  const h = setup.humans[0];
  const me = g.players[h];
  const n = g.players.length;
  const places = g.players.map(p => (g.winner === p ? 1 : p.place || n));
  const won = g.winner === me || !!g.winners?.includes(me);
  const note = { lines: [] };
  // Ranked: your rating on this format's ladder
  if (setup.ranked) {
    const r = recordRanked({ format: setup.format, you: h, places, oppRatings: setup.seats.map(s => (levelNow(setup.strength) ? levelNow(setup.strength)?.rating : setup.format === 'commander' ? aiRating(s.bracket) : 1500)) });
    note.lines.push(`<b>Ranked ${esc(formatOf(setup.format).name)}:</b> ${r.delta >= 0 ? '+' : ''}${r.delta} → ${r.rating} · ${esc(r.after.label)}${r.after.label !== r.before.rank.label && r.games > PLACEMENT ? ` (was ${esc(r.before.rank.label)})` : r.games === PLACEMENT ? ' (placement done)' : ''}`);
  }
  // Challenges
  const matchWon = !!(setup.matchGame && match && matchOver(match) && match.wins[h] >= 2);
  const c = recordChallenges({
    won, format: baseKey(setup.format), seats: n, rounds: g.round, spells: me.stats.spells, damage: me.stats.damage,
    colors: deckColors(setup.seats[h].deck), matchWon, oneVsOne: n === 2,
    draft: (setup.draft12 || []).includes(h), bracket: setup.seats[h].bracket ?? (+(/** @type {HTMLSelectElement} */ ($('tableBracket')).value) || null),
  });
  for (const t of c.done) note.lines.push(`✔ Challenge complete: ${esc(t)}`);
  // (Round 12, item 2352) an event weekend's game counts double toward the deck's rank (a separate count; nothing to spend)
  { const ev = eventNow(); const bonus = ev.live && won ? eventBonus(ev.kind, { draft: (setup.draft12 || []).includes(h), bracket: setup.seats[h].bracket, rounds: g.round }) : 0; if (bonus) { const k = deckKey(learnAs(setup.seats[h].deck)); const eb = store('ct.eventBonus14') || {}; eb[k] = (eb[k] || 0) + bonus; store('ct.eventBonus14', eb); note.lines.push(`✦ ${esc(ev.name)}: this win counts double toward ${esc(setup.seats[h].deck?.deckName || 'the deck')}'s rank`); } }
  // Badges, including deck mastery (the deck you played)
  const fresh = [...c.badges, ...checkBadges(undefined, mastery(learnAs(setup.seats[h].deck)).level)];
  for (const b of fresh) note.lines.push(`🏅 New badge: <b>${esc(b)}</b>`);
  // Your record against each opponent's deck (the Rivals tab)
  const rec = store(RIVALS) || {};
  setup.seats.forEach((s, i) => {
    if (i === h) return;
    const k = rivalKeyOf(i, s);
    const r = rec[k] ||= { name: s.deck.deckName, w: 0, l: 0 };
    if (places[h] < places[i]) r.w++; else r.l++;
    r.at = Date.now();
  });
  store(RIVALS, rec);
  return note;
}

// ---------- history: every finished game (not batch runs), newest first, kept in the browser profile
// (recorded by stats16.js: gameEntry and recordHistory)
function renderHistory() {
  const list = savedGames();
  if (!list.length) { $('historyBody').innerHTML = emptyState('No finished games yet', 'Play or watch a game to its end and it is listed here, with wins by deck.'); return; }
  const mine = list.filter(h => h.seats.some(s => s.you));
  const myWins = mine.filter(h => h.seats[h.winner]?.you).length;
  // Wins by deck across every game
  const decks = new Map();
  for (const h of list) for (const [i, s] of h.seats.entries()) {
    const d = decks.get(s.deck) || { games: 0, wins: 0 };
    d.games++;
    if (h.winner === i) d.wins++;
    decks.set(s.deck, d);
  }
  const top = [...decks.entries()].filter(([, d]) => d.games >= 2).sort((a, b) => b[1].wins / b[1].games - a[1].wins / a[1].games).slice(0, 8);
  const avg = list.reduce((a, h) => a + h.rounds, 0) / list.length;
  $('historyBody').innerHTML = (Object.keys(ladder().formats).length ? `<h3>Ranked ladder</h3>${ladderHtml(false).replace(/^<h3>/, '<p>').replace('</h3>', '</p>')}` : '') + `
    <ul><li><b>${list.length}</b> games, average ${avg.toFixed(1)} rounds</li>
      ${mine.length ? `<li>You played <b>${mine.length}</b> and won <b>${myWins}</b> (${Math.round((myWins / mine.length) * 100)}%)</li>` : '<li class="muted">You haven\'t played a seat yourself yet.</li>'}
      ${list.some(h => h.online) ? `<li>${list.filter(h => h.online).length} with friends online</li>` : ''}</ul>
    ${top.length ? `<h3>Decks that win most</h3><table><thead><tr><th>Deck</th><th class="num">Games</th><th class="num">Wins</th></tr></thead><tbody>
      ${top.map(([n, d]) => `<tr><td>${esc(n)}</td><td class="num">${d.games}</td><td class="num">${d.wins} (${Math.round((d.wins / d.games) * 100)}%)</td></tr>`).join('')}</tbody></table>` : ''}
    <h3>Games</h3><table><thead><tr><th>When</th><th>Winner</th><th>Table</th><th class="num">Rounds</th></tr></thead><tbody>
      ${list.slice(0, 200).map(h => `<tr><td>${esc(whenText(h.at, { dateStyle: 'short', timeStyle: 'short' }))}</td>
        <td>${h.winner != null ? `<b>${esc(h.seats[h.winner].name)}</b> <span class="muted">${esc(h.seats[h.winner].deck)}</span>${h.reason ? `<br><small class="muted">${esc(h.reason)}</small>` : ''}` : 'Draw'}</td>
        <td>${h.seats.map((s, i) => `<span class="${i === h.winner ? 'hist-win' : ''}">${esc(s.name)}${s.you ? ' (you)' : s.friend ? ' (friend)' : ''}</span>`).join(', ')}</td>
        <td class="num">${h.rounds}</td></tr>`).join('')}</tbody></table>`;
}
$('btnHistory').addEventListener('click', () => { renderHistory(); $('historyModal').hidden = false; });
$('btnHistoryClose').addEventListener('click', () => { $('historyModal').hidden = true; });
$('btnHistoryClear').addEventListener('click', async () => { if (await askUser('Clear the history of every game, and the statistics made from it? Badges and achievements stay. This can\'t be undone.', { title: 'Clear history', confirm: 'Clear', danger: true })) { clearHistory(); renderHistory(); } });

// ---------- Progress window: ladder, challenges, rivals, badges
let progressTab = 'overview';
$('btnProgress').addEventListener('click', () => { renderProgress(); $('progressModal').hidden = false; });
$('btnProgressClose').addEventListener('click', () => { $('progressModal').hidden = true; });
document.querySelectorAll('.prog-tab').forEach(b => b.addEventListener('click', () => { progressTab = b.dataset.tab; renderProgress(); }));
// ---------- Limited ladder and leagues (item 166): an Elo rating from Draft / Sealed matches against the AI drafters'
// decks, and a record per draft, played until 7 match wins or 3 losses. No entry fees: a new draft starts a new league.
const LIMLAD = 'ct.limLadder';
const limLadder = () => store(LIMLAD) || { rating: 1500, games: 0, peak: 1500, leagues: [], current: null };
function startLeague(label, mine, rivals, first) {
  const l = limLadder();
  if (l.current && (l.current.wins || l.current.losses)) l.leagues.unshift({ ...l.current, rivals: undefined, mine: undefined, done: true, at: Date.now() });
  l.leagues = l.leagues.slice(0, 30);
  l.current = { id: Date.now(), label, mine, rivals, next: Math.max(0, rivals.indexOf(first)), wins: 0, losses: 0, record: [] };
  store(LIMLAD, l);
}
// (a league match is one where you play seat 1 with this draft's deck against its current rival, in Limited)
function leagueMatch() {
  const l = limLadder(), c = l.current;
  if (!c || !setup || setup.format !== 'limited' || setup.humans.length !== 1 || setup.human !== 0 || setup.loadedReplay) return null;
  const src = s => (s.source || '').trim();
  return src(seats[0]) === c.mine.trim() && src(seats[1]) === c.rivals[c.next]?.trim() ? c : null;
}
function recordLeague(won) {
  const l = limLadder(), c = l.current;
  if (!c) return null;
  // Elo against an AI drafter rated 1500
  const exp = 1 / (1 + 10 ** ((1500 - l.rating) / 400)), k = l.games < 10 ? 40 : 24;
  const delta = Math.round(k * ((won ? 1 : 0) - exp));
  l.rating += delta; l.games++; l.peak = Math.max(l.peak, l.rating);
  if (won) c.wins++; else c.losses++;
  c.record.push(won ? 'W' : 'L');
  c.next = (c.next + 1) % c.rivals.length;
  const over = c.wins >= 7 || c.losses >= 3;
  if (over) { l.leagues.unshift({ id: c.id, label: c.label, wins: c.wins, losses: c.losses, record: c.record, done: true, at: Date.now() }); l.current = null; }
  store(LIMLAD, l);
  return { delta, rating: l.rating, wins: c.wins, losses: c.losses, over };
}
function limLadderHtml() {
  const l = limLadder();
  if (!l.games && !l.current) return '<h3>Limited</h3><p class="muted">Draft or seal a pool and play it one on one (Draft / Sealed → Put in seats, then play seat 1 yourself): each match against the other drafters\' decks counts for a Limited rating and the draft\'s league, played until 7 match wins or 3 losses.</p>';
  const c = l.current;
  return `<h3>Limited</h3><p>Rating <b>${l.rating}</b> (peak ${l.peak}) after ${l.games} match${l.games === 1 ? '' : 'es'}.${c ? ` Current league: <b>${esc(c.label)}</b> ${c.wins}–${c.losses} ${c.record.join('')}` : ''}</p>
    ${l.leagues.length ? `<ul>${l.leagues.slice(0, 10).map(x => `<li>${esc(x.label)}: ${x.wins}–${x.losses}${x.wins >= 7 ? ' 🏆' : ''} <span class="muted">${esc(dayText(x.at))}</span></li>`).join('')}</ul>` : ''}`;
}
function ladderHtml(withButton = true) {
  const l = ladder();
  const rows = Object.entries(l.formats).sort((a, b) => b[1].games - a[1].games);
  return `<h3>Season ${l.season} <span class="muted">since ${esc(dayText(l.startedAt))}</span></h3>
    ${rows.length ? `<table><thead><tr><th>Format</th><th>Rank</th><th class="num">Rating</th><th class="num">Games</th><th class="num">Wins</th><th class="num">Peak</th><th>Last games</th></tr></thead><tbody>
      ${rows.map(([k, f]) => { const r = rankOf(f.rating, f.games); return `<tr><td>${esc(formatOf(k).name)}</td><td><span class="rank-chip rank-${r.tier.toLowerCase()}">${esc(r.label)}</span></td><td class="num">${f.games >= PLACEMENT ? f.rating : '–'}</td><td class="num">${f.games}</td><td class="num">${f.wins}</td><td class="num">${f.games >= PLACEMENT ? f.peak : '–'}</td>
        <td>${f.history.slice(0, 10).map(x => `<span class="${x.won ? 'good' : 'bad'}" title="${esc(whenText(x.at))}">${x.delta >= 0 ? '+' : ''}${x.delta}</span>`).join(' ')}</td></tr>`; }).join('')}</tbody></table>`
      : '<p class="muted">No ranked games yet. Tick <b>Ranked</b> on the setup screen, choose "You play this seat" for one seat, and play.</p>'}
    <p class="muted">Ranked games are scored against the AI pilots (Elo, a rating per format, starting at 1500). In Commander, a pilot's rating follows its seat's bracket (bracket 1 = 1200 up to 5 = 1800); in other formats it's 1500. The first ${PLACEMENT} games place you; then Bronze, Silver, Gold, Platinum and Diamond have divisions III, II and I, and Mythic is 1900 and up. In ranked games undo, rewinding, Reveal hands and Explain are off.</p>
    ${limLadderHtml()}
    ${l.past.length ? `<h3>Past seasons</h3><ul>${l.past.map(s => `<li>Season ${s.season}: ${Object.entries(s.formats).map(([k, f]) => `${esc(formatOf(k).name)} ${esc(f.rank)} (peak ${f.peak})`).join(' · ') || 'no games'}</li>`).join('')}</ul>` : ''}
    ${withButton ? '<p><button class="btn small" id="btnNewSeason" title="Ratings move halfway back to 1500 and placement starts over; this season is kept in Past seasons">Start a new season</button></p>' : ''}`;
}
function renderProgress() {
  document.querySelectorAll('.prog-tab').forEach(b => b.classList.toggle('primary', b.dataset.tab === progressTab));
  const body = $('progressBody');
  if (progressTab === 'overview') {
    // (Phase 9) your profile: the name goes on the seat you play and is shown to friends whose tables you join
    checkAchievements();
    const hist = savedGames(), human = allSeats.find(s => s.style === 'human');
    body.innerHTML = overviewHtml(totals(hist), { name: prefs.myName || human?.name || '', pic: avatarUrl() || '', level: playerLevel(hist, Object.values(store('ct.daily') || {}).filter(v => v === 'solved').length, store('ct.statsOld')), recent: hist, achievements: achievementList(), when: dayText, img: imgUrl });
    $('ovName').addEventListener('change', e => {
      const name = /** @type {HTMLInputElement} */ (e.target).value.trim().slice(0, 24);
      prefs.myName = name; store('ct.prefs', prefs);
      if (!name) return;
      store('ct.name', name);
      const mine = allSeats.find(s => s.style === 'human') || allSeats[0];
      mine.name = name; persist(); renderSeats(); renderAccount();
      notice(`You are ${name} from the next game.`);
    });
    $('ovPic').addEventListener('click', () => { $('progressModal').hidden = true; $('btnDisplay').click(); setTimeout(() => $('dispAvatars').scrollIntoView({ block: 'center' }), 60); });
  } else if (progressTab === 'stats') body.innerHTML = statsHtml(totals());
  else if (progressTab === 'achievements') { checkAchievements(); body.innerHTML = achievementsHtml(achievementList(), dayText); }
  else if (progressTab === 'ladder') {
    body.innerHTML = ladderHtml();
    $('btnNewSeason')?.addEventListener('click', async () => { if (await askUser('Start a new season? Ratings move halfway back to 1500 and placement starts over.', { title: 'New season', confirm: 'Start' })) { newSeason(); renderProgress(); } });
  } else if (progressTab === 'challenges') {
    const c = challenges();
    const row = x => `<li class="${x.done ? 'ch-done' : ''}">${x.done ? '✔' : '○'} ${esc(x.text)} <span class="muted">${x.done ? 'done' : `${x.n}/${x.need}`}</span></li>`;
    body.innerHTML = `<p><b>Streak:</b> ${c.streak.count} day${c.streak.count === 1 ? '' : 's'} in a row (best ${c.streak.best}) · ${c.completed} challenge${c.completed === 1 ? '' : 's'} completed in all</p>
      ${c.event ? `<h3>${esc(c.event.name)} <span class="muted">${esc(c.event.countdown)}</span></h3><ul class="ch-list">${row(c.event)}</ul>` : c.next ? `<p class="muted">Next event: <b>${esc(c.next.name)}</b> · ${esc(c.next.countdown)} (Friday to Sunday, one extra challenge; nothing to buy).</p>` : ''}
      <h3>Today <span class="muted">${esc(countdownTo(new Date(new Date().setHours(24, 0, 0, 0))))}</span></h3><ul class="ch-list">${c.daily.map(row).join('')}</ul>
      <h3>This week <span class="muted">(from Monday ${esc(c.week)})</span></h3><ul class="ch-list">${c.weekly.map(row).join('')}</ul>
      <p class="muted">Challenges count games where you play one seat yourself (not puzzles, loaded replays or games with friends online). New daily challenges come each day and weekly ones each Monday. Doing at least one daily challenge a day keeps your streak going. They're just for fun: the only rewards are badges.</p>`;
  } else if (progressTab === 'badges') {
    const got = badges();
    body.innerHTML = `<div class="badge-grid">${BADGE_LIST.map(b => `<div class="badge ${got[b.id] ? 'got' : ''}"><div class="badge-medal">${got[b.id] ? '🏅' : '🔒'}</div><b>${esc(b.name)}</b><span class="muted">${esc(b.text)}</span>${got[b.id] ? `<small class="muted">${esc(dayText(got[b.id]))}</small>` : ''}</div>`).join('')}</div>
      <p class="muted">${Object.keys(got).length} of ${BADGE_LIST.length} earned. Badges are only for show.</p>`;
  } else if (progressTab === 'records') {
    // (Round 12, items 2201, 2270, 2276 to 2280) your own boards, from the games kept on this PC: Games, Draft or
    // Puzzles; the top ten, then 11 to 100, each with the deck's commander; your level; problem reports saved
    const hist = savedGames();
    const kind = prefs.recordsBoard || 'games';
    const lv = playerLevel(hist, Object.values(store('ct.daily') || {}).filter(v => v === 'solved').length, store('ct.statsOld'));
    const r = boards(hist);
    const reports = +(store('ct.reports12') || 0) || 0;
    const seg = `<div class="seg" role="group" aria-label="Which board">${[['games', 'Games'], ['draft', 'Draft'], ['puzzles', 'Puzzles']].map(([k, l]) => `<button class="${kind === k ? 'on' : ''}" data-board="${k}">${l}</button>`).join('')}</div>`;
    const line = (d, i) => `<li class="rec-row"><span class="rec-n">${i + 1}</span>${d.art ? `<img src="${esc(imgUrl(d.art))}" alt="" loading="lazy">` : '<span class="rec-noart" aria-hidden="true"></span>'}<span><b>${esc(d.deck)}</b>${d.cmd ? `<small class="muted">${esc(d.cmd)}</small>` : ''}</span><span class="rec-v"><b data-roll="${d.wins}">${d.wins}</b> win${d.wins === 1 ? '' : 's'} <small class="muted">of ${d.games}${d.fastest ? ` · round ${d.fastest}` : ''}</small></span></li>`;
    let main = '';
    if (kind === 'puzzles') {
      const days = Object.entries(store('ct.daily') || {}).filter(([, v]) => v === 'solved').map(([d]) => +d).sort((a, b) => b - a);
      main = `<p>Puzzles of the day solved: <b data-roll="${days.length}">${days.length}</b>.</p>${days.length ? `<p class="muted">Most recent: day ${days.slice(0, 10).join(', ')}</p>` : '<p class="muted">Not yet: Puzzles → Puzzle of the day.</p>'}`;
    } else {
      const b = board(hist, kind);
      main = `<p class="muted">${kind === 'draft' ? 'Games you played with a deck you drafted in Commander Draft.' : 'Every game you played a seat in.'} ${b.games} game${b.games === 1 ? '' : 's'}, ${b.wins} win${b.wins === 1 ? '' : 's'}.</p>
        <h3>The top ten</h3>${b.top.length ? `<ol class="rec-board">${b.top.map(line).join('')}</ol>` : '<p class="muted">Not yet.</p>'}
        ${b.rest.length ? `<details><summary>11 to ${10 + b.rest.length}</summary><ol class="rec-board" start="11">${b.rest.map((d, i) => line(d, i + 10)).join('')}</ol></details>` : ''}`;
    }
    body.innerHTML = `<div class="rec-level"><span class="lv-ring" style="--p:${Math.round(lv.share * 100)}"><b data-roll="${lv.level}">${lv.level}</b></span><span><b>Level ${lv.level}</b><small class="muted">${lv.into} of ${lv.need} points to level ${lv.level + 1}. Points come from games played and won, and puzzles solved; they can't be spent.</small></span></div>
      <div class="stat-row">${[['Games', r.games], ['Wins', r.wins], ['Best streak', r.bestStreak], ['Reports saved', reports]].map(([l, v]) => `<div class="stat"><b class="stat-v" data-roll="${v}">${v}</b><span class="stat-l">${l}</span></div>`).join('')}</div>
      ${reports ? `<p class="rec-badge">🛠 <b>Bug hunter</b> <span class="muted">You saved ${reports} problem report${reports === 1 ? '' : 's'} (Start menu → Report a problem). Thank you: send them with your report. Kept only as a count on this PC.</span></p>` : ''}
      ${seg}${main}
      <p class="muted">Made from your game history on this PC. Nothing is online.</p>`;
    body.querySelectorAll('[data-board]').forEach(b => b.addEventListener('click', () => { prefs.recordsBoard = /** @type {HTMLElement} */ (b).dataset.board; store('ct.prefs', prefs); renderProgress(); }));
    rollNumbers(body);
  } else if (progressTab === 'looks') {
    // (Round 12, items 2343 to 2353) what you earned by playing: a sigil, and for each deck a sleeve, a playmat and a
    // second card that wears its finish; how far you are to the next; your decks as a wall; season marks. Never sold.
    const ctx = { ...cosmeticCtx() };
    const lv = ctx.level;
    const keys = Object.keys(store('ct.learn') || {}).filter(k => !k.startsWith('#'));
    const decks = keys.map(k => ({ k, m: mastery(k.split(' + ').map(name => ({ name }))), bonus: (store('ct.eventBonus14') || {})[k] || 0 })).filter(x => x.m.games).sort((a, b) => b.m.level - a.m.level).slice(0, 30);
    const sleeves = BACKS.filter(b => b.id.startsWith('sl-') || !b.skin);
    const marks = seasonMarks(ladder().past);
    const opt = (list, cur, ok, label) => list.map(x => `<option value="${esc(x.id)}" ${x.id === cur ? 'selected' : ''} ${ok(x) ? '' : 'disabled'}>${esc(label(x))}${ok(x) ? '' : ' (locked)'}</option>`).join('');
    body.innerHTML = `<p class="muted">Looks earned by playing: nothing here is sold, and none of it changes a game.</p>
      <div class="looks14-row"><label>Your sigil <select class="input" id="lk14Sigil">${opt(SIGILS, prefs.sigil14 || 'none', x => lv >= x.level, x => x.level ? `${x.name} (level ${x.level})` : x.name)}</select></label>
        <span class="lk14-sig">${sigilShown(prefs.sigil14 || 'none', lv).svg ? `<img src="${sigilShown(prefs.sigil14, lv).svg}" alt="">` : ''} Level ${lv}</span>
        ${marks.length ? `<span class="muted">Season marks: ${marks.map(m => `<span class="season14" title="Season ${m.season}: ${esc(m.best)}">S${m.season}</span>`).join(' ')}</span>` : ''}</div>
      <h3>Next to earn</h3><ul class="lk14-next">${[...sleeves.filter(b => !unlocked(b, ctx)), ...SIGILS.filter(x => x.level > lv).map(x => ({ name: `${x.name} sigil`, unlock: { level: x.level } })), ...PLAYMATS.filter(x => x.level > lv).map(x => ({ name: `${x.name} playmat`, unlock: { level: x.level } }))].slice(0, 6).map(x => { const p = unlockProgress(x, ctx); return `<li><b>${esc(x.name)}</b> <span class="lk14-bar" style="--v:${p.need ? p.have / p.need : 0}"><i></i></span> <small class="muted">${esc(p.text)}</small></li>`; }).join('') || '<li class="muted">Everything is earned.</li>'}</ul>
      <h3>Your decks</h3>${decks.length ? `<div class="wall14">${decks.map(({ k, m, bonus }) => `<div class="wall14-deck" data-k="${esc(k)}"><b>${esc(k)}</b><small class="muted">level ${m.level} · ${deckRank(m.level)}${bonus ? ` · +${bonus} event game${bonus === 1 ? '' : 's'}` : ''}</small>
        <label>Sleeve <select class="input" data-lk="back">${opt([{ id: '', name: 'Same as everywhere', unlock: null }, ...sleeves], prefs.deckBacks14?.[k] || '', x => unlocked(x, ctx), x => x.name)}</select></label>
        <label>Playmat <select class="input" data-lk="mat">${opt(PLAYMATS, prefs.deckMats14?.[k] || 'none', x => lv >= x.level, x => x.name)}</select></label>
        <label>Also wears the finish <input class="input" data-lk="card" placeholder="A card name in this deck" value="${esc(prefs.finishCard14?.[k] || '')}" ${earnedFinishes(m.level).length ? '' : 'disabled title="Earns a finish at level 3"'}></label></div>`).join('')}</div>` : '<p class="muted">Play a game with a deck to see it here.</p>'}`;
    $('lk14Sigil')?.addEventListener('change', e => { prefs.sigil14 = /** @type {HTMLSelectElement} */ (e.target).value; store('ct.prefs', prefs); renderProgress(); });
    body.querySelectorAll('.wall14-deck [data-lk]').forEach(el => el.addEventListener('change', e => {
      const t = /** @type {HTMLInputElement} */ (e.target), k = /** @type {HTMLElement} */ (t.closest('.wall14-deck')).dataset.k || '';
      const key = { back: 'deckBacks14', mat: 'deckMats14', card: 'finishCard14' }[t.dataset.lk || ''];
      prefs[key] = { ...(prefs[key] || {}), [k]: t.value.trim().slice(0, 141) || undefined };
      store('ct.prefs', prefs);
      notice('Saved: it shows from the next game with this deck.');
    }));
  } else if (progressTab === 'finishes') {
    // (items 2169, 2202) each deck's rank from its mastery, and the holo finishes it has earned for its commander
    const keys = Object.keys(store('ct.learn') || {}).filter(k => !k.startsWith('#'));
    const rows = keys.map(k => { const m = mastery(k.split(' + ').map(name => ({ name }))); return { k, m: { ...m, level: m.level + eventLevels14(k) } }; }).filter(x => x.m.games).sort((a, b) => b.m.level - a.m.level).slice(0, 40);
    const chosen = prefs.finishes || {};
    body.innerHTML = `<p class="muted">A deck ranks up as it plays and wins (its mastery level). Ranks earn holo finishes for its commander on the table: ${FINISHES.map(f => `<b>${esc(f.name)}</b> at level ${f.level}`).join(', ')}. Earned by playing only.</p>
      ${rows.length ? `<table class="libtable"><thead><tr><th>Deck</th><th class="num">Level</th><th>Rank</th><th>Finish</th></tr></thead><tbody>${rows.map(({ k, m }) => { const got = earnedFinishes(m.level); return `<tr><td>${esc(k)}</td><td class="num">${m.level}</td><td>${deckRank(m.level)}</td><td>${got.length ? `<select class="sbracket" data-finish="${esc(k)}"><option value="">None</option>${got.map(f => `<option value="${f.id}" ${chosen[k] === f.id ? 'selected' : ''} title="${esc(f.blurb)}">${esc(f.name)}</option>`).join('')}</select> <span class="holo-swatch holo-${chosen[k] || 'none'}"></span>` : `<span class="muted">level ${FINISHES[0].level} earns the first</span>`}</td></tr>`; }).join('')}</tbody></table>` : emptyState('No decks yet', 'Play games with a deck and it ranks up here.')}`;
    body.querySelectorAll('[data-finish]').forEach(sel => sel.addEventListener('change', e => {
      const t = /** @type {HTMLSelectElement} */ (e.target);
      prefs.finishes = { ...(prefs.finishes || {}), [t.dataset.finish || '']: t.value || undefined };
      store('ct.prefs', prefs);
      renderProgress();
    }));
  } else if (progressTab === 'gauntlet') renderGauntlet();
  else if (progressTab === 'unlocks') renderUnlocks();
  else renderRivals();
}

// ---------- Unlocks (item 167): every avatar and card back, and how far along you are toward each locked one
function renderUnlocks() {
  checkBadges();
  const ctx = cosmeticCtx();
  const toward = it => {
    const u = it.unlock;
    if (!u || unlocked(it, ctx)) return 1;
    if (u.games) return Math.min(1, (ctx.games || 0) / u.games);
    if (u.mastery) return Math.min(1, (ctx.maxMastery || 0) / u.mastery);
    const b = BADGE_LIST.find(x => x.id === u.badge);
    const pr = b?.progress?.();
    return pr ? Math.min(1, pr[0] / pr[1]) : 0;
  };
  const row = (it, preview) => { const p = toward(it), done = unlocked(it, ctx); return `<div class="unlock-row ${done ? 'got' : ''}">${preview}<div><b>${esc(it.name)}</b> ${done ? '✔' : '🔒'}<br><span class="muted">${esc(unlockText(it, BADGE_LIST))}</span>${done ? '' : `<div class="mastery-bar"><span style="width:${Math.round(p * 100)}%"></span></div>`}</div></div>`; };
  $('progressBody').innerHTML = `<h3>Avatars</h3><div class="unlock-grid">${AVATARS.filter(a => a.url).map(a => row(a, `<img decoding="async" class="unlock-av" src="${a.url}" alt="">`)).join('')}</div>
    <h3>Card backs</h3><div class="unlock-grid">${BACKS.map(b => row(b, `<span class="unlock-back" style="background:${b.css}"></span>`)).join('')}</div>
    <p class="muted">Everything is earned by playing; nothing is sold. Choose them in Settings.</p>`;
}
// ---------- Gauntlet (item 162): beat a chain of rivals one on one with your deck; one loss ends the run.
// Rivals come from the EDHTop16 top 8 (1v1 Commander), your library, or random decks of the table's format.
const GAUNTLET = 'ct.gauntlet';
function renderGauntlet(msg = '') {
  const g = store(GAUNTLET) || { best: {}, run: null };
  const body = $('progressBody');
  const best = Object.entries(g.best || {}).map(([k, v]) => `<li>${esc(GAUNTLET_FROM[k] || k)}: ${v.wins} win${v.wins === 1 ? '' : 's'} in a row${v.cleared ? ' (cleared)' : ''} <span class="muted">${esc(dayText(v.at))}</span></li>`).join('');
  const run = g.run;
  body.innerHTML = run ? `<h3>${esc(GAUNTLET_FROM[run.from])}: rival ${run.beaten + 1} of ${run.rivals.length}</h3>
      <p>Your deck: <b>${esc(run.mine.name)}</b> · ${esc(formatOf(run.format).name)} · ${run.beaten} beaten so far.</p>
      <ol class="gauntlet-list">${run.rivals.map((r, i) => `<li class="${i < run.beaten ? 'ch-done' : i === run.beaten ? 'gl-next' : 'muted'}">${i < run.beaten ? '✔ ' : ''}${esc(r.name)}</li>`).join('')}</ol>
      <p><button class="btn primary" data-gl="fight">Fight ${esc(run.rivals[run.beaten].name)}</button> <button class="btn ghost" data-gl="quit">Give up the run</button></p>`
    : `<p>Beat a chain of rivals one on one with the deck in seat 1; one loss ends the run. Your best run from each pool is kept.</p>
      <p><label>Rivals <select id="glFrom" class="sbracket">${Object.entries(GAUNTLET_FROM).map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select></label>
        <button class="btn primary" data-gl="start">Start a run</button></p>`;
  body.innerHTML += `${best ? `<h3>Best runs</h3><ul>${best}</ul>` : ''}${msg ? `<p class="muted">${esc(msg)}</p>` : ''}`;
  body.querySelector('[data-gl="start"]')?.addEventListener('click', () => startGauntlet(/** @type {HTMLSelectElement} */ ($('glFrom')).value));
  body.querySelector('[data-gl="quit"]')?.addEventListener('click', async () => { if (await askUser('Give up this run? It counts as it stands.', { title: 'Give up the run', confirm: 'Give up', danger: true })) { endGauntlet(false); renderGauntlet(); } });
  body.querySelector('[data-gl="fight"]')?.addEventListener('click', fightGauntlet);
}
const GAUNTLET_FROM = { meta: 'EDHTop16 top 8 (1v1 Commander)', library: 'Your deck library', random: 'Random decks of the table\'s format' };
async function startGauntlet(from) {
  const say = t => renderGauntlet(t);
  const mine = seats[0];
  if (!mine.source.trim()) { say('Put your deck in seat 1 first (any source but an empty seat).'); return; }
  let rivals = [], format = formatKey;
  try {
    if (from === 'meta') { rivals = (await topCommanders({ count: 8 })).slice(0, 8).map(c => ({ name: c.name, source: `edhtop16:${c.name}` })); format = 'commander1v1'; }
    else if (from === 'library') {
      const own = mine.source.trim();
      rivals = (await listDecks()).filter(d => d.text.trim() !== own).sort(() => Math.random() - 0.5).slice(0, 8).map(d => ({ name: d.name, source: d.text }));
      if (rivals.length < 3) { say('The gauntlet needs at least three other decks in your library.'); return; }
    } else rivals = Array.from({ length: 6 }, (_, i) => ({ name: `Random rival ${i + 1}`, source: 'random' }));
  } catch (err) { say(`Couldn't gather rivals: ${err.message}`); return; }
  // (commander decks fight at the 1v1 Commander table; a four-player format becomes 1v1 Commander)
  if (formatOf(format).seats !== 2) format = formatOf(format).commander ? 'commander1v1' : 'standard';
  const g = store(GAUNTLET) || { best: {} };
  g.run = { from, format, rivals, beaten: 0, mine: { name: mine.deck?.deckName || mine.name, source: mine.source } };
  store(GAUNTLET, g);
  renderGauntlet();
}
function endGauntlet(cleared) {
  const g = store(GAUNTLET);
  if (!g?.run) return;
  const b = g.best[g.run.from];
  if (!b || g.run.beaten > b.wins || (cleared && !b.cleared)) g.best[g.run.from] = { wins: g.run.beaten, cleared, at: Date.now() };
  g.run = null;
  store(GAUNTLET, g);
}
async function fightGauntlet() {
  const g = store(GAUNTLET), run = g?.run;
  if (!run) return;
  const rival = run.rivals[run.beaten];
  renderGauntlet(`Loading ${rival.name}…`);
  try {
    const mine = await loadDeck(run.mine.source, () => {}, { format: run.format });
    const theirs = await loadDeck(rival.source, () => {}, { format: run.format });
    $('progressModal').hidden = true; $('setup').hidden = true; $('startMenu').hidden = true;
    match = null;
    newGame({
      customSeats: [{ name: 'You', deck: mine, style: 'human' }, { name: rival.name === `Random rival ${run.beaten + 1}` ? theirs.deckName : rival.name, deck: theirs, style: guessStyle(theirs) }],
      format: run.format,
      after: game => {
        const won = game.winner === game.players[0];
        const cur = store(GAUNTLET);
        // (counted once: a rewound or replayed game doesn't count again)
        if (cur?.run && cur.run.beaten === run.beaten && cur.run.from === run.from) {
          if (won) { cur.run.beaten++; store(GAUNTLET, cur); if (cur.run.beaten >= cur.run.rivals.length) endGauntlet(true); }
          else endGauntlet(false);
          checkBadges();
        }
        const after = store(GAUNTLET);
        const open = () => { progressTab = 'gauntlet'; renderProgress(); $('progressModal').hidden = false; };
        return {
          html: won ? (after?.run ? `✔ <b>${esc(rival.name)} beaten.</b> ${after.run.beaten} in a row; next: ${esc(after.run.rivals[after.run.beaten].name)}.` : '🏆 <b>Gauntlet cleared!</b> Every rival beaten.') : `<b>The run ends</b> after ${run.beaten} win${run.beaten === 1 ? '' : 's'}.`,
          buttons: [{ label: 'Back to the gauntlet', primary: true, fn: open }], noRematch: true,
        };
      },
    });
  } catch (err) { renderGauntlet(`Couldn't start the fight: ${err.message}`); }
}

// Rivals: named AI decks to play against, each with a strength tier and your record against it
async function rivalList() {
  /** @type {any[]} */
  const out = CEDH_PRESETS.map(p => ({ name: p.name, source: p.list, format: 'commander', kind: 'cEDH preset', key: deckKey(parseText(p.list).entries.filter(e => e.commander).map(e => ({ name: e.name }))) }));
  try {
    for (const d of await listDecks()) {
      const cmd = parseText(d.text).entries.filter(e => e.commander);
      out.push({ name: d.name, source: d.text, format: cmd.length ? 'commander' : null, kind: 'Your library', key: cmd.length ? deckKey(cmd.map(e => ({ name: e.name }))) : `library: ${d.name}` });
    }
  } catch { /* the library needs the local server */ }
  try {
    for (const c of (await topCommanders({ count: 8 })).slice(0, 8)) out.push({ name: c.name, source: `edhtop16:${c.name}`, format: 'commander', kind: 'Tournament meta', key: deckKey(c.name.split(' / ').map(name => ({ name }))), art: c.art });
  } catch { /* offline with nothing saved */ }
  return out;
}
// Strength from how the deck has done in every game it played (deck mastery records), relative to
// an even share of wins at its table size
function rivalTier(key, format) {
  // (the key is learn.js's deckKey: commander names joined by " + ")
  const m = mastery(key.split(' + ').map(name => ({ name })));
  if (m.games < 5) return { tier: '?', text: `Not rated yet (${m.games} of 5 games)` };
  // (decks without a commander are remembered as "format: name #id", which names their format)
  const named = key.match(/^(\w+): /)?.[1];
  const seatsN = formatOf(format || (FORMATS[named] ? named : 'commander')).seats;
  const r = (m.wins / m.games) * seatsN;
  const tier = r >= 1.6 ? 'S' : r >= 1.2 ? 'A' : r >= 0.8 ? 'B' : 'C';
  return { tier, text: `Tier ${tier}: wins ${Math.round((m.wins / m.games) * 100)}% of ${m.games} games` };
}
async function renderRivals() {
  const body = $('progressBody');
  body.innerHTML = '<p class="muted">Gathering rivals…</p>';
  const list = await rivalList();
  if (progressTab !== 'rivals') return;
  const rec = store(RIVALS) || {};
  body.innerHTML = `<p class="muted">AI decks to take on: the built-in cEDH decks, your deck library and the current tournament meta. <b>Play</b> puts one in an AI seat (switching the format if it needs to). The tier comes from how the deck has done in all its games; your record counts the games you played against it.</p>
    <table><thead><tr><th>Rival</th><th>From</th><th>Tier</th><th class="num">You vs it</th><th></th></tr></thead><tbody>
    ${list.map((r, i) => { const t = rivalTier(r.key, r.format); const y = rec[r.key]; return `<tr><td><b>${esc(r.name)}</b>${r.format ? ` <span class="muted">${esc(formatOf(r.format).name)}</span>` : ''}</td><td class="muted">${esc(r.kind)}</td>
      <td><span class="tier-chip tier-${t.tier === '?' ? 'x' : t.tier.toLowerCase()}" title="${esc(t.text)}">${t.tier === '?' ? '–' : t.tier}</span></td>
      <td class="num">${y ? `${y.w}–${y.l}` : '–'}</td><td><button class="btn small rival-play" data-i="${i}">Play</button></td></tr>`; }).join('')}
    ${Object.entries(rec).filter(([k]) => !list.some(r => r.key === k)).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 30).map(([k, y]) => { const t = rivalTier(k, null); return `<tr><td><b>${esc(y.name)}</b></td><td class="muted">Faced before</td>
      <td><span class="tier-chip tier-${t.tier === '?' ? 'x' : t.tier.toLowerCase()}" title="${esc(t.text)}">${t.tier === '?' ? '–' : t.tier}</span></td><td class="num">${y.w}–${y.l}</td><td></td></tr>`; }).join('')}</tbody></table>`;
  body.querySelectorAll('.rival-play').forEach(b => b.addEventListener('click', () => {
    const r = list[+b.dataset.i];
    // Commander decks need the Commander table; a library deck without a commander keeps a duel format
    if (r.format && formatKey !== r.format) setFormat(r.format, { quiet: true });
    else if (!r.format && formatOf(formatKey).commander) setFormat('standard', { quiet: true });
    const i = seats.findIndex((s, k) => k > 0 && !['human', 'remote'].includes(s.style));
    const at = i >= 0 ? i : seats.length - 1;
    Object.assign(seats[at], { source: r.source, deck: null, rivalKey: r.key, rivalSource: r.source, ...(r.kind === 'cEDH preset' ? { style: 'cedh' } : {}) });
    persist();
    renderSeats();
    $('progressModal').hidden = true;
    $('setup').hidden = false;
    $('setupStatus').textContent = `${r.name} is in ${seats[at].name}'s seat. Choose "You play this seat" for your own seat, then click "Load decks & shuffle up".`;
  }));
}

// The Ranked switch on the setup screen
$('rankedSel').checked = !!prefs.ranked;
// AI look-ahead (lookahead.js): on unless switched off; saved with each game so replays stay exact
$('lookaheadSel').checked = prefs.lookahead !== false;
$('aiStrength').innerHTML = `<option value="auto">AI strength: by bracket</option>${Object.entries(LEVELS).map(([k, l]) => `<option value="${k}" title="${esc(l.about)}">AI strength: ${l.label}</option>`).join('')}`;
$('aiStrength').value = levelOf(prefs.aiStrength) || 'auto';
// Coach (item 168): off in Ranked and puzzles; only for seats played on this PC
$('coachOn').checked = !!prefs.coach;
$('coachOn').addEventListener('change', e => { prefs.coach = /** @type {HTMLInputElement} */ (e.target).checked; store('ct.prefs', prefs); if (game) for (const p of game.players) if (p.agent.human && p.agent.ui === humanUI || p.agent.ui instanceof SeatUI) p.agent.coach = prefs.coach && !setup.ranked && !setup.puzzle; });
function withCoach(a) { a.coach = !!prefs.coach && !setup.ranked && !setup.puzzle; return a; }
$('aiStrength').addEventListener('change', e => { prefs.aiStrength = e.target.value; store('ct.prefs', prefs); $('lookaheadSel').disabled = e.target.value !== 'auto'; });
$('lookaheadSel').disabled = $('aiStrength').value !== 'auto';
$('lookaheadSel').addEventListener('change', e => { prefs.lookahead = e.target.checked; store('ct.prefs', prefs); });
$('rankedSel').addEventListener('change', e => {
  prefs.ranked = e.target.checked; store('ct.prefs', prefs);
  const humans = seats.filter(s => s.style === 'human').length;
  $('setupStatus').textContent = prefs.ranked ? (humans === 1 ? `Ranked ${fmt().name}: this game counts on your ladder.` : 'Ranked counts games where exactly one seat is "You play this seat".') : '';
});

// ---------- log filters: one kind of event, or one player
$('logFilter').addEventListener('change', e => { $('log').dataset.f = e.target.value; $('log').scrollTop = $('log').scrollHeight; });
$('logSeat').addEventListener('change', e => { $('log').dataset.seat = e.target.value; $('log').scrollTop = $('log').scrollHeight; });
// Log search (item 123): only lines containing the text (turn headers stay)
$('logSearch').addEventListener('input', e => {
  const q = e.target.value.trim().toLowerCase();
  for (const el of $('log').children) if (!el.classList.contains('turn')) el.classList.toggle('search-hide', !!q && !el.textContent.toLowerCase().includes(q));
  // (a search looks inside folded turns too)
  $('log').classList.toggle('searching', !!q);
});
// Fold turns (item 288): finished turns are folded to their heading and summary; the current one stays open
const syncLogFold = () => { document.body.classList.toggle('log-fold', !!prefs.logFold); $('logFold').setAttribute('aria-pressed', String(!!prefs.logFold)); };
syncLogFold();
$('logFold').addEventListener('click', () => {
  prefs.logFold = !prefs.logFold;
  store('ct.prefs', prefs);
  syncLogFold();
  const heads = /** @type {HTMLElement[]} */ ([...$('log').querySelectorAll('.le.turn')]);
  heads.forEach((h, i) => foldTurn(h, !!prefs.logFold && i < heads.length - 1));
  $('log').scrollTop = $('log').scrollHeight;
});
$('logSearch').addEventListener('keydown', e => e.stopPropagation());
function fillLogSeats() {
  const opts = '<option value="">All players</option>' + (game?.players || []).map(p => `<option value="${p.idx}">${esc(p.name)}</option>`).join('');
  if ($('logSeat').dataset.v !== opts) { $('logSeat').innerHTML = opts; $('logSeat').dataset.v = opts; $('log').dataset.seat = ''; }
}
// Light or dark theme (dark by default, or whatever the system prefers on first visit)
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  $('btnTheme').textContent = t === 'dark' ? '☀' : '☾';
  $('btnTheme').title = t === 'dark' ? 'Switch to the light theme' : 'Switch to the dark theme';
}
const systemTheme = () => (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
// Skins (Display → Skin, css/skins.css): Nightspire, Highkeep, Brass Meridian. They are dark looks, so the dark theme
// stays on while one is chosen; Grimoire (no skin) follows the Theme setting as before.
// Items 433-442: a different skin for the start menu ("same" by default), "random" picks one per game, hovering a
// choice in Display previews it, ☀ and Shift+K step through every look, and the change is announced.
const SKINS = ['nightspire', 'highkeep', 'brass', 'vellum', 'plain'];
const SKIN_NAMES = { '': 'Grimoire', nightspire: 'Nightspire', highkeep: 'Highkeep', brass: 'Brass Meridian', vellum: 'Vellum night', plain: 'Plain (fastest)' };
// Light versions (item 485): these skins have a light page too; the others are dark only
const LIGHT_SKINS = ['nightspire', 'highkeep', 'brass'];
let gameSkin = SKINS[Math.floor(Math.random() * 3)];
const tableSkin = () => (prefs.skin === 'random' ? gameSkin : SKINS.includes(prefs.skin) ? prefs.skin : '');
const menuSkin = () => (SKINS.includes(prefs.menuSkin) ? prefs.menuSkin : prefs.menuSkin === 'grimoire' ? '' : tableSkin());
/** @type {string | null} */
let previewSkin = null;
const currentSkin = () => (previewSkin !== null ? previewSkin : $('startMenu').hidden ? tableSkin() : menuSkin());
function applySkin(announce = false) {
  const root = document.documentElement, s = currentSkin(), was = root.dataset.skin || '';
  if (s) root.dataset.skin = s; else delete root.dataset.skin;
  const light = (prefs.theme || systemTheme()) === 'light';
  // a skin without a light version stays dark; one with a light version follows the Theme setting
  applyTheme(s && !LIGHT_SKINS.includes(s) ? 'dark' : light ? 'light' : 'dark');
  // Seasonal touches (item 488): a few days around the solstices and the end of October, unless turned off
  const md = new Date().getMonth() * 100 + new Date().getDate();
  root.dataset.season = prefs.noSeason ? '' : md >= 1215 || md <= 105 ? 'winter' : md >= 1025 && md <= 1101 ? 'harvest' : '';
  Music.setStyle(s || 'grimoire');
  Sound.style = s;
  if (!prefs.back && was !== s) applyDisplay(true);
  if (was !== s) {
    // (item 465) a short cross-fade between looks, skipped with Fewer animations
    root.classList.add('skin-switch'); setTimeout(() => root.classList.remove('skin-switch'), 450);
    if (announce) notice(`Look: ${SKIN_NAMES[s] || 'Grimoire'}${s && LIGHT_SKINS.includes(s) && light ? ' (light)' : ''}`);
  }
}
new MutationObserver(() => applySkin()).observe($('startMenu'), { attributes: true, attributeFilter: ['hidden'] });
// (item 466) animations pause while the window is hidden or minimised
document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('tab-hidden', document.hidden));
applySkin();
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (!prefs.theme) applySkin(); });
$('dispTheme').addEventListener('change', e => { if (e.target.value) prefs.theme = e.target.value; else delete prefs.theme; store('ct.prefs', prefs); applySkin(); });
$('dispSkin').addEventListener('change', e => { const v = e.target.value; if (SKINS.includes(v) || v === 'random') prefs.skin = v; else delete prefs.skin; store('ct.prefs', prefs); previewSkin = null; applySkin(true); });
$('dispSeason').addEventListener('change', e => { if (e.target.checked) delete prefs.noSeason; else prefs.noSeason = true; store('ct.prefs', prefs); applySkin(); });
$('dispMenuSkin').addEventListener('change', e => { const v = e.target.value; if (v) prefs.menuSkin = v; else delete prefs.menuSkin; store('ct.prefs', prefs); applySkin(); });
// Hovering a skin's button in Display shows it until the pointer leaves the row
{
  const segOf = () => /** @type {HTMLElement | null} */ ($('dispSkin').nextElementSibling);
  $('displayModal').addEventListener('pointerover', e => {
    const b = e.target instanceof Element ? e.target.closest('.seg-b') : null;
    if (!b || b.parentElement !== segOf()) return;
    const v = /** @type {HTMLElement} */ (b).dataset.v || '';
    const next = v === 'random' ? null : v;
    if (next !== previewSkin) { previewSkin = next; applySkin(); }
  });
  $('displayModal').addEventListener('pointerout', e => {
    const seg = segOf();
    if (previewSkin === null || !seg || (e.relatedTarget instanceof Node && seg.contains(e.relatedTarget))) return;
    previewSkin = null; applySkin();
  });
}
// ☀ / ☾ and Shift+K step through the looks: Grimoire dark, Grimoire light, then each skin
const LOOKS = [['dark', ''], ['light', ''], ...SKINS.map(s => ['dark', s])];
function nextLook() {
  const s = tableSkin(), t = document.documentElement.dataset.theme;
  const i = LOOKS.findIndex(([th, sk]) => sk === s && (s || th === t));
  const [th, sk] = LOOKS[(i + 1) % LOOKS.length];
  prefs.theme = th;
  if (sk) prefs.skin = sk; else delete prefs.skin;
  delete prefs.menuSkin;
  store('ct.prefs', prefs); applySkin(true);
  const after = LOOKS[(i + 2) % LOOKS.length];
  $('btnTheme').title = `Change the look (Shift+K). Next: ${after[1] ? SKIN_NAMES[after[1]] : `Grimoire ${after[0]}`}`;
}
$('btnTheme').addEventListener('click', nextLook);
// A new game with "Random each game" draws its skin (item 438); nothing in the game depends on it
function rollGameSkin() {
  if (prefs.skin === 'random') { gameSkin = SKINS[Math.floor(Math.random() * SKINS.length)]; applySkin(true); }
  // games started in each skin unlock its card back for every look (item 489)
  const s = tableSkin();
  if (s) { prefs.skinGames = { ...(prefs.skinGames || {}), [s]: (prefs.skinGames?.[s] || 0) + 1 }; store('ct.prefs', prefs); }
}
$('btnFull').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => notice("This window can't go full screen.", { tone: 'warn' })); });
document.addEventListener('fullscreenchange', () => { const on = !!document.fullscreenElement; $('btnFull').setAttribute('aria-pressed', String(on)); $('btnFull').dataset.tip = on ? 'Leave full screen' : 'Full screen'; });
{
  const bar = $('actionBar'), grip = $('abGrip');
  const put = pos => {
    // (on a phone the bar is pinned to the bottom edge)
    if (!pos || innerWidth <= 600) { bar.classList.remove('moved'); bar.style.left = ''; bar.style.top = ''; return; }
    const w = bar.offsetWidth || 760, h = bar.offsetHeight || 80;
    const x = Math.max(4, Math.min(innerWidth - w - 4, pos.x)), y = Math.max(4, Math.min(innerHeight - h - 4, pos.y));
    bar.classList.add('moved');
    bar.style.left = `${x}px`; bar.style.top = `${y}px`;
  };
  const save = pos => { if (pos) prefs.barPos = pos; else delete prefs.barPos; store('ct.prefs', prefs); put(pos); };
  let start = null;
  grip.addEventListener('pointerdown', e => { const r = bar.getBoundingClientRect(); start = { dx: e.clientX - r.left, dy: e.clientY - r.top }; grip.setPointerCapture(e.pointerId); e.preventDefault(); });
  grip.addEventListener('pointermove', e => { if (start) put({ x: e.clientX - start.dx, y: e.clientY - start.dy }); });
  grip.addEventListener('pointerup', e => { if (!start) return; const r = bar.getBoundingClientRect(); start = null; grip.releasePointerCapture(e.pointerId); if (bar.classList.contains('moved')) save({ x: Math.round(r.left), y: Math.round(r.top) }); });
  grip.addEventListener('dblclick', () => save(null));
  grip.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
    if (e.key === 'Home') { e.preventDefault(); e.stopPropagation(); save(null); return; }
    if (!d) return;
    e.preventDefault(); e.stopPropagation();
    const r = bar.getBoundingClientRect();
    save({ x: Math.round(r.left + d[0]), y: Math.round(r.top + d[1]) });
  });
  // (put back where it was left each time it appears, and kept on screen when the window changes size)
  new MutationObserver(() => { if (!bar.hidden && prefs.barPos) put(prefs.barPos); }).observe(bar, { attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('resize', () => { if (!bar.hidden && prefs.barPos) put(prefs.barPos); });
}
$('followMode').checked = !!prefs.follow;
$('soundOn').checked = !!prefs.sound;
Sound.enabled = !!prefs.sound;
// Separate volumes for the music and the effects (Display window)
Sound.volume = (prefs.volFx ?? 100) / 100;
Music.setVolume((prefs.volMusic ?? 100) / 100);
// (program phase 3) the whole mix, the place's own air, its weather, and loud moments softened
for (const [id, key, fader] of /** @type {[string, string, 'master' | 'amb'][]} */ ([['volMaster', 'volMaster', 'master'], ['volAmb', 'volAmb', 'amb']])) {
  Mixer.set(fader, (prefs[key] ?? 100) / 100); $(id).value = String(prefs[key] ?? 100);
  $(id).addEventListener('input', e => { prefs[key] = +e.target.value; store('ct.prefs', prefs); Mixer.set(fader, prefs[key] / 100); });
}
Mixer.soft = !!prefs.sndSoft; $('sndSoft').checked = !!prefs.sndSoft; Sfx.weather = !!prefs.sndWeather; $('sndWeather').checked = !!prefs.sndWeather;
Sfx.real = prefs.sndReal !== false; $('sndReal').checked = Sfx.real;
$('sndReal').addEventListener('change', e => { prefs.sndReal = e.target.checked; store('ct.prefs', prefs); Sfx.setReal(prefs.sndReal); Sound.play('shuffle'); });
$('sndSoft').addEventListener('change', e => { prefs.sndSoft = Mixer.soft = e.target.checked; store('ct.prefs', prefs); Sound.play('spellR'); });
$('sndWeather').addEventListener('change', e => { prefs.sndWeather = e.target.checked; store('ct.prefs', prefs); Sfx.setWeather(prefs.sndWeather); });
Music.where = () => { const g = $('startMenu').hidden ? game : null, b = document.getElementById('builderModal'); return { scene: sceneFor({ build: !!b && !b.hidden, menu: !g, g, me: setup?.human ?? -1 }), tension: tension(g) }; };
$('volMusic').value = String(prefs.volMusic ?? 100);
$('volFx').value = String(prefs.volFx ?? 100);
$('volMusic').addEventListener('input', e => { prefs.volMusic = +e.target.value; store('ct.prefs', prefs); Music.setVolume(prefs.volMusic / 100); });
$('volFx').addEventListener('input', e => { prefs.volFx = +e.target.value; store('ct.prefs', prefs); Sound.volume = prefs.volFx / 100; if (typeof syncSound === 'function') syncSound(); });
$('volFx').addEventListener('change', () => Sound.play('cast'));
// Browsers only start audio after a click or key press, so the music starts on the first one
if (prefs.sound) document.addEventListener('pointerdown', () => Sound.setEnabled(prefs.sound), { once: true });
document.body.classList.toggle('follow', !!prefs.follow);
$('followMode').addEventListener('change', e => { prefs.follow = e.target.checked; store('ct.prefs', prefs); document.body.classList.toggle('follow', prefs.follow); view?.render(); });
// (program phase 3) picking a card on the table ticks, quietly
document.addEventListener('pointerdown', e => { if (prefs.sound && e.button === 0 && e.target instanceof Element && e.target.closest('.table .card')) Sound.play('select'); });
// (item 461) with a skin on, buttons click in the skin's voice
document.addEventListener('pointerdown', e => { if (prefs.sound && Sound.style && e.target instanceof Element && e.target.closest('.btn, .sm-btn, .seg-b, .modal-x')) Sound.play('click'); });
$('soundOn').addEventListener('change', e => { prefs.sound = e.target.checked; store('ct.prefs', prefs); Sound.setEnabled(prefs.sound); if (prefs.sound) Sound.play('land'); syncSound(); });
// (Round 12, items 2171, 2172, 2177) sound mode, a quick volume slider and a mute button beside the Sound switch
Sound.setMode(prefs.soundMode);
const SND_ICON = {"on":"<svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 9h4l5-4v14l-5-4H4z\" fill=\"currentColor\"/><path d=\"M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\"/></svg>","off":"<svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 9h4l5-4v14l-5-4H4z\" fill=\"currentColor\"/><path d=\"M16.5 9.5l5 5M21.5 9.5l-5 5\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\"/></svg>","bell":"<svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z\" fill=\"currentColor\"/><path d=\"M10 20a2 2 0 0 0 4 0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/></svg>","bellOff":"<svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\"/><path d=\"M4 4l16 16\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\"/></svg>"};
function syncSound() {
  const on = !!prefs.sound;
  $('soundMode').textContent = !on ? 'Muted' : prefs.soundMode === 'simple' ? 'Simple' : 'Full';
  $('soundMute').innerHTML = on ? SND_ICON.on : SND_ICON.off;
  $('soundMute').setAttribute('aria-pressed', String(!on));
  $('soundMute').setAttribute('aria-label', on ? 'Mute' : 'Unmute');
  /** @type {HTMLInputElement} */ ($('soundOn')).checked = on;
  /** @type {HTMLInputElement} */ ($('volQuick')).value = String(prefs.volFx ?? 100);
  $('volQuickSay').textContent = `${prefs.volFx ?? 100}%`;
  /** @type {HTMLInputElement} */ ($('volFx')).value = String(prefs.volFx ?? 100);
}
function setSound(on) { prefs.sound = on; store('ct.prefs', prefs); Sound.setEnabled(on); syncSound(); }
$('soundMode').addEventListener('click', () => {
  // Full → Simple → Muted → Full
  if (!prefs.sound) { prefs.soundMode = 'full'; Sound.setMode('full'); setSound(true); Sound.play('yourTurn'); return; }
  if (prefs.soundMode !== 'simple') { prefs.soundMode = 'simple'; Sound.setMode('simple'); store('ct.prefs', prefs); syncSound(); Sound.play('yourTurn'); return; }
  setSound(false);
});
$('soundMute').addEventListener('click', () => setSound(!prefs.sound));
$('volQuick').addEventListener('input', e => { prefs.volFx = +(/** @type {HTMLInputElement} */ (e.target)).value; store('ct.prefs', prefs); Sound.volume = prefs.volFx / 100; syncSound(); });
$('volQuick').addEventListener('change', () => Sound.play('cast'));
syncSound();
// (items 2175, 2176) a soft chime when a decision opens for you, and a notification when this window is hidden
function syncNotify() { const on = !!prefs.notify && typeof Notification !== 'undefined' && Notification.permission === 'granted'; $('btnNotify').innerHTML = on ? SND_ICON.bell : SND_ICON.bellOff; $('btnNotify').setAttribute('aria-pressed', String(on)); }
$('btnNotify').addEventListener('click', async () => {
  if (typeof Notification === 'undefined') { notice('This browser has no notifications.'); return; }
  if (prefs.notify) { prefs.notify = false; store('ct.prefs', prefs); syncNotify(); return; }
  const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  prefs.notify = perm === 'granted'; store('ct.prefs', prefs); syncNotify();
  if (perm !== 'granted') notice('Notifications are blocked for this page in the browser.');
});
syncNotify();
let lastChime = 0;
setYourMoveHook(on => {
  if (!on || !game || game.over) return;
  // (Round 12, items 2313, 2386) a buzz where the device can; nothing during quiet hours
  buzz14();
  if (quiet14()) return;
  if (Date.now() - lastChime > 6000) { lastChime = Date.now(); Sound.play('priority'); }
  if (prefs.notify && document.hidden && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try { const n = new Notification('Your move', { body: `Spellbook Table: turn ${game.turn}`, tag: 'ct-your-move' }); n.onclick = () => { window.focus(); n.close(); }; } catch { /* not allowed here */ }
  }
});

// Moxfield bookmarklet: runs on moxfield.com in your own browser and copies the decklist
const moxScript = `(async()=>{try{const id=location.pathname.split('/').filter(Boolean)[1];if(!/moxfield\\.com$/.test(location.hostname)||!id){alert('Open a Moxfield deck page first, then click this bookmark.');return}
const d=await(await fetch('https://api2.moxfield.com/v3/decks/all/'+id)).json();const b=d.boards||{};
const rows=s=>Object.values((b[s]||{}).cards||{}).map(c=>c.quantity+' '+c.card.name);
const t=['Commander',...rows('commanders'),'','Deck',...rows('mainboard')].join('\\n');
try{await navigator.clipboard.writeText(t);alert('Copied '+(d.name||'the deck')+'. Paste it into a Spellbook Table seat.')}
catch(e){const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;inset:10%;z-index:99999;width:80%;height:80%';document.body.append(a);a.select();alert('Press Ctrl+C to copy the selected decklist.')}}
catch(e){alert('Could not read this deck: '+e.message)}})()`;
$('moxBookmarklet').href = `javascript:${encodeURIComponent(moxScript.replace(/\n/g, ''))}`;
$('moxBookmarklet').addEventListener('click', e => { e.preventDefault(); $('setupStatus').textContent = "Drag this button to your bookmarks bar, then click it on a Moxfield deck page. Clicking it here does nothing."; });
$('revealHands').addEventListener('change', e => { if (view) { view.revealHands = e.target.checked; view.render(); } });
$('explainMode').addEventListener('change', e => { if (game) game.explain = e.target.checked; });
$('btnDecks').addEventListener('click', () => {
  if (game && !clock.paused) togglePlay();
  renderSeats();
  $('btnCloseSetup').hidden = !game;
  $('setup').hidden = false;
});
$('btnCloseSetup').addEventListener('click', () => { $('setup').hidden = true; });
// (Round 12, item 2265) friends can sit first and choose their deck after; the table waits for every seat to be Ready
$('btnLoad').addEventListener('click', async () => {
  if (lobbyOpen) {
    const choosing = seats.filter(s => s.style === 'remote' && !s.lobbyChoice && !s.source.trim());
    if (choosing.length && !(await askUser(`${choosing.map(s => s.name).join(', ')} ${choosing.length === 1 ? 'is' : 'are'} still choosing a commander. Start anyway? They get random decks.`, { title: 'Not everyone is ready', confirm: 'Start anyway', cancel: 'Wait' }))) return;
  }
  loadAll();
});
// ---------- brackets for the whole table
$('tableBracket').innerHTML = bracketOptions(null).replace('Any bracket', 'Choose…');
$('tableBracket').addEventListener('change', e => {
  const b = e.target.value ? +e.target.value : null;
  seats.forEach(s => { s.bracket = b; if (/^(random)?$/i.test(s.source.trim())) s.deck = null; });
  persist();
  renderSeats();
  $('setupStatus').textContent = b ? `Every seat set to bracket ${b} (${BRACKETS[b].name}). Empty seats get a deck built for it${b === 5 ? ' from EDHTop16 tournament results' : ''}.` : '';
});

// ---------- cEDH meta browser (EDHTop16 + cEDH Decklist Database)
let metaTab = 'top';
const seatButtons = src => seats.map((s, i) => `<button class="btn small seatpick" style="--pc:${s.color}" data-src="${esc(src)}" data-seat="${i}" title="Load into ${esc(s.name)}'s seat">${i + 1}</button>`).join('');
async function renderMeta() {
  const q = $('metaSearch').value.trim().toLowerCase();
  const body = $('metaBody');
  $('btnMetaTop4').hidden = metaTab !== 'top';
  $('metaPeriod').disabled = metaTab === 'trend';
  $('metaStatus').textContent = 'Loading…';
  if (!body.querySelector('table, .ddb-row')) body.innerHTML = loadingRows(8);
  try {
    if (metaTab === 'top') {
      const f = metaFilter();
      const top = await topCommanders({ count: 60, ...f });
      const rows = top.filter(c => !q || c.name.toLowerCase().includes(q) || c.colorId.toLowerCase().includes(q));
      body.innerHTML = `<table><thead><tr><th class="num">#</th><th>Commander</th><th>Colors</th><th class="num">Meta share</th><th class="num">Win rate</th><th class="num">Top-cut rate</th><th class="num">Entries</th><th>Load into seat</th></tr></thead><tbody>
        ${rows.map(c => `<tr><td class="num">${top.indexOf(c) + 1}</td><td>${esc(c.name)}</td><td>${symbolize([...c.colorId].map(x => `{${x}}`).join('') || '{C}')}</td>
          <td class="num">${(c.metaShare * 100).toFixed(1)}%</td><td class="num">${(c.winRate * 100).toFixed(1)}%</td><td class="num">${(c.conversionRate * 100).toFixed(1)}%</td><td class="num">${c.count}</td>
          <td class="seatpicks">${seatButtons(`edhtop16:${c.name}`)}</td></tr>`).join('')}</tbody></table>`;
      $('metaStatus').textContent = `${top.length} commanders from EDHTop16, ${$('metaPeriod').selectedOptions[0].text.toLowerCase()}, events of ${f.minSize}+ players${f.colorId ? `, color identity ${f.colorId}` : ''}${offlineNote(`top:60:${f.timePeriod}:${f.minSize}:${f.colorId}`)}`;
    } else if (metaTab === 'ddb') {
      const decks = await ddbDecks();
      const rows = decks.filter(d => !q || `${d.title} ${d.commanders.join(' ')} ${d.section} ${d.colors.join('')}`.toLowerCase().includes(q));
      const sections = [...new Set(rows.map(d => d.section))];
      body.innerHTML = sections.map(sec => `<h3>${esc(sec || 'Other')}</h3>` + rows.filter(d => d.section === sec).map(d => `
        <div class="ddb-row">
          <div class="ddb-main"><b>${esc(d.title)}</b> <span class="muted">${esc(d.commanders.join(' + '))}</span> ${symbolize(d.colors.map(x => `{${x}}`).join(''))}
            <details><summary class="muted">About this deck · updated ${esc(d.updated)}</summary><p>${esc(d.description)}</p>
              <p>${d.lists.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.name)}</a>`).join(' · ')}${d.discord ? ` · <a href="${esc(d.discord)}" target="_blank" rel="noopener">Discord</a>` : ''}</p>
              <p class="muted">The Moxfield lists can be imported with the Moxfield bookmarklet on the setup screen. The seat buttons load the newest EDHTop16 tournament list for these commanders.</p></details></div>
          <div class="seatpicks">${seatButtons(`edhtop16:${edhtop16Name(d.commanders)}`)}</div>
        </div>`).join('')).join('') || emptyState('No decks match', 'Try fewer words, or clear the filters.');
      $('metaStatus').textContent = `${decks.length} archetypes from the cEDH Decklist Database${offlineNote('ddb')}`;
    } else {
      // Trends (item 155): each commander's share and win rate in the last year, 6 months, 3 months and month (the
      // windows overlap, so a share higher in the month than the year means rising), and between saved visits
      const f = metaFilter();
      const W = [['ONE_YEAR', 'Year'], ['SIX_MONTHS', '6 mo'], ['THREE_MONTHS', '3 mo'], ['ONE_MONTH', 'Month']];
      const lists = [];
      for (const [p] of W) lists.push(await topCommanders({ count: 60, timePeriod: p, minSize: f.minSize, colorId: f.colorId }));
      const names = lists[3].slice(0, 25).map(c => c.name).filter(n => !q || n.toLowerCase().includes(q));
      const stat = (i, n) => lists[i].find(c => c.name === n);
      const hist = trendHistory('ONE_MONTH', f.minSize);
      // (a single-series sparkline: share in each window, oldest left; hover a point for its value)
      const spark = vals => {
        const pts = vals.map((v, i) => [6 + i * 26, v]).filter(p => p[1] != null);
        if (pts.length < 2) return '';
        const top = Math.max(...pts.map(p => p[1]), 0.001);
        const y = v => 26 - (v / top) * 20;
        return `<svg class="spark" width="96" height="30" viewBox="0 0 96 30" role="img" aria-label="Share by window"><polyline fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" points="${pts.map(([x, v]) => `${x},${y(v).toFixed(1)}`).join(' ')}"/>${pts.map(([x, v], i) => `<circle cx="${x}" cy="${y(v).toFixed(1)}" r="4" fill="currentColor"><title>${W[i]?.[1] || ''} ${(v * 100).toFixed(1)}%</title></circle>`).join('')}</svg>`;
      };
      const pc = v => (v == null ? '–' : `${(v * 100).toFixed(1)}%`);
      body.innerHTML = `<table class="trend"><thead><tr><th>Commander</th>${W.map(([, l]) => `<th class="num">${l}</th>`).join('')}<th>Share</th><th>Trend</th><th class="num">Win rate (month)</th><th class="num">Win rate (year)</th>${hist.length >= 2 ? '<th>Your visits</th>' : ''}<th>Load into seat</th></tr></thead><tbody>
        ${names.map(n => {
          const sh = W.map((_, i) => stat(i, n)?.metaShare ?? null);
          const ratio = sh[0] ? sh[3] / sh[0] : null;
          const trend = ratio == null ? '<span class="muted">new</span>' : ratio > 1.2 ? '▲ rising' : ratio < 0.8 ? '▼ falling' : '– steady';
          const visits = hist.map(s => s.top.find(t => t[0] === n)?.[1] ?? null);
          return `<tr><td>${esc(n)}</td>${sh.map(v => `<td class="num">${pc(v)}</td>`).join('')}<td>${spark(sh)}</td><td>${trend}</td>
            <td class="num">${pc(stat(3, n)?.winRate)}</td><td class="num">${pc(stat(0, n)?.winRate)}</td>${hist.length >= 2 ? `<td>${spark(visits)}</td>` : ''}<td class="seatpicks">${seatButtons(`edhtop16:${n}`)}</td></tr>`;
        }).join('')}</tbody></table>
        <p class="muted">Meta share in tournaments of ${f.minSize}+ players over the last year, 6 months, 3 months and month. The windows overlap, so a commander whose share in the month is well above its share over the year is rising.${hist.length >= 2 ? ` "Your visits" shows its monthly share on each day you opened this (${hist.length} days since ${esc(hist[0].day)}).` : ' Each day you open the meta browser a snapshot is kept, and a "Your visits" column appears from the second day.'}</p>`;
      $('metaStatus').textContent = `Top ${names.length} commanders of the last month${offlineNote(`top:60:ONE_MONTH:${f.minSize}:${f.colorId}`)}`;
    }
  } catch (e) {
    $('metaStatus').textContent = `Couldn't load: ${e.message}`;
    body.innerHTML = errorBox("Couldn't load the meta", `${e.message}. The rest of the game works without it.`);
    body.querySelector('[data-retry]')?.addEventListener('click', () => renderMeta());
  }
}
// The meta browser's EDHTop16 filters (time period, event size, exact color identity)
function metaFilter() {
  const colors = [...document.querySelectorAll('#metaFilters .color-pick input:checked')].map(x => x.value).join('');
  return { timePeriod: $('metaPeriod').value, minSize: +$('metaSize').value, colorId: colors };
}
const offlineNote = key => (offlineSince.has(key) ? ` · offline: saved copy from ${dayText(offlineSince.get(key))}` : '');
$('metaFilters').addEventListener('change', () => renderMeta());
function seatMeta(i, src) {
  Object.assign(seats[i], { source: src, deck: null, bracket: 5, style: ['human', 'remote'].includes(seats[i].style) ? seats[i].style : 'auto' });
  persist();
  renderSeats();
  $('metaStatus').textContent = `${src.replace(/^edhtop16:/, '')} goes into ${seats[i].name}'s seat. Close this and click "Load decks".`;
}
$('btnMeta').addEventListener('click', () => { $('metaModal').hidden = false; renderMeta(); });
// ---------- Collection (collection.js, item 147)
function showCollection(msg = '') {
  const s = collectionSummary();
  $('collectionSummary').innerHTML = (s ? `<b>${s.total}</b> cards (${s.unique} different), last changed ${dayText(s.at)}.` : 'No collection yet.') + (msg ? ` <span class="muted">${esc(msg)}</span>` : '');
  $('btnCollectionClear').hidden = $('btnCollectionExport').hidden = !s;
}
const drawCollection = () => openCollView({ el: $('collectionBrowse'), decks: listDecks, parse: t => parseText(t), sets: setsState().list, img: imgUrl, onChange: () => showCollection(), ask: (text, now) => askUser(text, { title: 'Tags', input: now, confirm: 'Save' }) }).catch(err => { $('collectionBrowse').innerHTML = errorBox("Couldn't show the collection", err.message); });
$('btnCollection').addEventListener('click', () => { reloadCollection(); showCollection(); $('collectionModal').hidden = false; drawCollection(); });
$('btnCollectionClose').addEventListener('click', () => { $('collectionModal').hidden = true; });
$('collectionFile').addEventListener('change', async e => { const f = /** @type {HTMLInputElement} */ (e.target).files?.[0]; if (f) $('collectionText').value = await f.text(); });
$('btnCollectionImport').addEventListener('click', () => {
  try {
    const s = importCollection($('collectionText').value, { replace: !$('collectionAdd').checked });
    $('collectionText').value = '';
    showCollection(`Imported: ${s.total} cards.`); drawCollection();
  } catch (err) { showCollection(err.message); }
});
$('btnCollectionClear').addEventListener('click', async () => { if (await askUser('Forget your collection? The decks you saved stay.', { title: 'Forget the collection', confirm: 'Forget', danger: true })) { clearCollection(); showCollection(); drawCollection(); } });

$('btnCollectionExport').addEventListener('click', () => download('collection.txt', exportCollection(), 'text/plain'));

// ---------- Commander precons (precons.js, item 146): by set, newest first
async function renderPrecons() {
  const q = $('preconSearch').value.trim().toLowerCase();
  $('preconStatus').textContent = 'Loading…';
  if (!$('preconBody').children.length || $('preconBody').querySelector('.empty-state')) $('preconBody').innerHTML = loadingRows(8);
  try {
    const list = await preconList();
    const rows = list.filter(d => !q || `${d.name} ${d.code} ${d.released}`.toLowerCase().includes(q));
    const sets = [...new Set(rows.map(d => d.code))];
    $('preconBody').innerHTML = sets.map(code => {
      const ds = rows.filter(d => d.code === code);
      return `<h3>${esc(code)} <span class="muted">${esc(ds[0].released.slice(0, 7))}</span></h3>${ds.map(d => `<div class="ddb-row"><div class="ddb-main"><b>${esc(d.name)}</b></div><div class="seatpicks">${seats.map((s, i) => `<button class="btn small preconseat" style="--pc:${s.color}" data-src="precon:${esc(d.file)}" data-name="${esc(d.name)}" data-seat="${i}" title="Put it in ${esc(s.name)}'s seat">${i + 1}</button>`).join('')}</div></div>`).join('')}`;
    }).join('') || emptyState('No decks match', 'Try fewer words, or clear the filters.');
    $('preconStatus').textContent = `${list.length} Commander precons${q ? `, ${rows.length} shown` : ''}`;
  } catch (e) {
    $('preconStatus').textContent = `Couldn't load the list from MTGJSON: ${e.message}`;
    $('preconBody').innerHTML = errorBox("Couldn't load the precon list", `${e.message}. Decks you seated before still load offline.`);
    $('preconBody').querySelector('[data-retry]')?.addEventListener('click', () => renderPrecons());
  }
}
$('btnPrecons').addEventListener('click', () => {
  // (precons are Commander decks: the table switches to Commander, as the cEDH meta browser does)
  if (formatKey !== 'commander') setFormat('commander');
  $('preconModal').hidden = false;
  renderPrecons();
});
$('btnPreconClose').addEventListener('click', () => { $('preconModal').hidden = true; });
$('preconSearch').addEventListener('input', () => renderPrecons());
$('preconBody').addEventListener('click', e => {
  const b = e.target.closest('.preconseat');
  if (!b) return;
  const i = +b.dataset.seat;
  Object.assign(seats[i], { source: b.dataset.src, deck: null, bracket: null });
  persist();
  renderSeats();
  $('preconStatus').textContent = `${b.dataset.name} goes into ${seats[i].name}'s seat. Close this and click "Load decks".`;
});
$('btnMetaClose').addEventListener('click', () => { $('metaModal').hidden = true; });
document.querySelectorAll('.meta-tabs button').forEach(b => b.addEventListener('click', () => {
  metaTab = b.dataset.mt;
  document.querySelectorAll('.meta-tabs button').forEach(x => x.classList.toggle('active', x === b));
  renderMeta();
}));
let metaTimer;
$('metaSearch').addEventListener('input', () => { clearTimeout(metaTimer); metaTimer = setTimeout(renderMeta, 200); });
$('metaBody').addEventListener('click', e => { const b = e.target.closest('.seatpick'); if (b) seatMeta(+b.dataset.seat, b.dataset.src); });
$('btnMetaTop4').addEventListener('click', async () => {
  const top = await topCommanders({ count: 60, ...metaFilter() });
  top.slice(0, 4).forEach((c, i) => Object.assign(seats[i], { source: `edhtop16:${c.name}`, deck: null, bracket: 5, style: ['human', 'remote'].includes(seats[i].style) ? seats[i].style : 'auto' }));
  persist();
  renderSeats();
  $('metaStatus').textContent = 'The four most-played cEDH commanders are seated. Close this and click "Load decks".';
});

// Four competitive (cEDH-style) decks; their pilots play the cEDH style automatically
$('btnCedh').addEventListener('click', () => {
  CEDH_PRESETS.forEach((d, i) => Object.assign(seats[i], { source: d.list, deck: null, style: seats[i].style === 'human' || seats[i].style === 'remote' ? seats[i].style : 'cedh' }));
  persist();
  renderSeats();
  $('setupStatus').textContent = 'cEDH decks seated with cEDH-style pilots. Click "Load decks & shuffle up".';
});
// One click: four random decks of the same bracket, then load them all
$('btnBracketTable').addEventListener('click', () => {
  const b = +$('tableBracket').value || 3;
  $('tableBracket').value = String(b);
  seats.forEach(s => Object.assign(s, { source: 'random', deck: null, bracket: b }));
  persist();
  renderSeats();
  $('setupStatus').textContent = `Dealing four bracket ${b} decks (${BRACKETS[b].name})…`;
  $('btnLoad').click();
});
$('btnAllRandom').addEventListener('click', () => {
  seats.forEach(s => { if (!s.source.trim()) { s.source = 'random'; s.deck = null; } });
  persist();
  renderSeats();
});
$('btnCloseZone').addEventListener('click', () => { els.zoneModal.hidden = true; });
els.zoneModal.addEventListener('click', e => { if (e.target === els.zoneModal) els.zoneModal.hidden = true; });
// (after a match: a new match with the decks as they were before sideboarding)
$('btnRematch').addEventListener('click', () => {
  $('results').hidden = true;
  // A puzzle, lesson or story chapter: the same board again (a new shuffle)
  if (setup?.puzzle) { newGame({ puzzle: setup.puzzle, puzzleDecks: setup.seats.map(s => s.deck), noLearning: true, format: setup.format, coach: setup.coach, after: setup.after }); return; }
  if (match) match = newMatch();
  newGame();
});
$('btnNextGame').addEventListener('click', () => { if (match && !matchOver(match)) nextMatchGame(); });
// Rematch with changes (item 131): the same seed with the decks rotated one seat along, or with any setup change
let nextSeed = null;
function takeNextSeed() { const s = nextSeed; nextSeed = null; return s; }
$('btnRotateDecks').addEventListener('click', () => {
  if (!setup || setup.puzzle || seats.some(s => !s.deck)) return;
  $('results').hidden = true;
  const decks = seats.map(s => { const a = /** @type {any} */ (s); return { deck: a.deck, source: a.source, rivalKey: a.rivalKey, rivalSource: a.rivalSource }; });
  seats.forEach((s, i) => Object.assign(s, decks[(i + decks.length - 1) % decks.length]));
  persist();
  renderSeats();
  if (match) match = newMatch();
  newGame({ seed: setup.seed });
});
$('btnSameSeed').addEventListener('click', () => {
  if (!setup) return;
  nextSeed = setup.seed;
  $('results').hidden = true;
  $('setup').hidden = false;
  $('setupStatus').textContent = `The next game uses the same seed (${setup.seed}): change seats, decks or pilots, then start.`;
});
// Format and match length on the setup screen
function editHouse(key) {
  openHouse({ key, onUse: k => { if (k === formatKey) syncFormatUI(); else setFormat(k); }, onRemove: k => setFormat(baseKey(k)) });
}
$('formatSel').innerHTML = formatOptions(formatKey);
$('formatSel').addEventListener('change', e => { if (e.target.value === '+new') { $('formatSel').value = formatKey; editHouse(formatKey.startsWith('house:') ? 'commander' : formatKey); } else setFormat(e.target.value); });
$('btnHouse').addEventListener('click', () => editHouse(formatKey));
$('tablePlayers').addEventListener('change', e => {
  prefs.tablePlayers = +e.target.value; store('ct.prefs', prefs);
  seats = allSeats.slice(0, seatCount());
  persist(); syncFormatUI(); renderSeats();
});
$('kingdomsMode').addEventListener('change', e => { prefs.kingdomsMode = e.target.value; store('ct.prefs', prefs); syncFormatUI(); renderSeats(); });
$('tableLife').addEventListener('change', e => { prefs.tableLife = +e.target.value; store('ct.prefs', prefs); });
$('bestOfSel').addEventListener('change', e => { prefs.bestOf = +e.target.value; store('ct.prefs', prefs); match = null; });
syncFormatUI();
renderSeats();
$('btnWatchReplay').addEventListener('click', () => { $('results').hidden = true; jumpTo(0); if (canRewind()) togglePlay(); });
$('btnChangeDecks').addEventListener('click', () => { $('results').hidden = true; $('btnDecks').click(); });
// (the finished game stays behind the menu; showMenu closes the results)
$('btnResultsMenu').addEventListener('click', showMenu);

// ---------- batch mode: many games at full speed, then a win-rate report per deck
let batchStop = false;
$('btnBatch').addEventListener('click', () => {
  if (game && !clock.paused) togglePlay();
  $('batchModal').hidden = false;
});
$('btnBatchClose').addEventListener('click', () => { batchStop = true; $('batchModal').hidden = true; });
$('btnBatchStop').addEventListener('click', () => { batchStop = true; });
$('btnBatchRun').addEventListener('click', () => runBatch(false));
$('btnBatchTune').addEventListener('click', () => runBatch(true));

const seatStyle = s => (['auto', 'human', 'remote'].includes(s.style) ? learnedStyle(learnAs(s.deck)) || guessStyle(s.deck) : s.style);

// One game at full speed (AI pilots in every seat); null if the run was stopped
async function quickGame(styles, seed = undefined) {
  const fast = { beat: async () => { if (batchStop) throw new Abort(); } };
  const g = new Game(seats.map((s, i) => ({ playerName: s.name || 'Player', deckName: s.deck.deckName, color: s.color, agent: new Agent(styles[i]), commanders: s.deck.commanders, learnAs: learnAs(s.deck), cards: s.deck.cards })), fast, { format: formatKey, spellbook: tableSpellbook(seats.map(s => s.deck)), ...(seed != null ? { seed } : {}) });
  await g.run();
  if (g.over) recordGame(g);
  return g.over ? g : null;
}

async function runBatch(tune) {
  const n = +$('batchCount').value;
  const status = t => { $('batchStatus').textContent = t; };
  $('btnBatchRun').disabled = $('btnBatchTune').disabled = true;
  $('btnBatchStop').hidden = false;
  $('batchBar').style.width = '0';
  batchStop = false;
  try {
    // Decks that haven't been loaded yet are fetched first (empty seats get random decks)
    for (const [i, s] of seats.entries()) {
      if (s.deck) continue;
      status(`Loading deck ${i + 1}…`);
      await loadSeatDeck(s, msg => status(`Seat ${i + 1}: ${msg}`));
    }
    if (tune) await tuneStyles(n, status);
    else await plainBatch(n, status);
  } catch (e) {
    status(`Batch failed: ${e.message}`);
  } finally {
    $('btnBatchRun').disabled = $('btnBatchTune').disabled = false;
    $('btnBatchStop').hidden = true;
  }
}

// Every seat tries every play style while the others keep theirs; the best one is suggested
async function tuneStyles(n, status) {
  const per = Math.max(5, Math.round(n / 4));
  // (not the two that play for the table rather than to win)
  const styles = Object.keys(STYLES).filter(k => k !== 'political' && k !== 'casual');
  const wins = seats.map(() => Object.fromEntries(styles.map(s => [s, 0])));
  const total = seats.length * styles.length * per;
  let done = 0;
  for (const [i] of seats.entries()) {
    for (const st of styles) {
      for (let k = 0; k < per; k++) {
        const g = await quickGame(seats.map((s, j) => (j === i ? st : seatStyle(s))));
        if (!g) { status(`Stopped after ${done} games`); return renderTune(wins, per, styles, done < total); }
        if (g.winner?.idx === i) wins[i][st]++;
        done++;
        $('batchBar').style.width = `${(done / total) * 100}%`;
        status(`Tuning ${seats[i].name}: ${STYLES[st]} (${done} / ${total} games)`);
        if (done % 4 === 0) { renderTune(wins, per, styles, true); await sleep(0); }
      }
    }
  }
  renderTune(wins, per, styles, false);
  status(`Done: ${total} games`);
}

function renderTune(wins, per, styles, partial) {
  // No recommendation when every style did equally well (or equally badly)
  const best = wins.map(w => (new Set(styles.map(s => w[s])).size === 1 ? null : styles.reduce((a, b) => (w[b] > w[a] ? b : a), styles[0])));
  const rows = seats.map((s, i) => `<tr style="--pc:${s.color}"><td><span class="dot"></span>${esc(s.name)}</td>
    ${styles.map(st => `<td class="num ${best[i] === st ? 'best' : ''}">${Math.round((wins[i][st] / per) * 100)}%</td>`).join('')}
    <td>${best[i] ? esc(STYLES[best[i]]) : 'No difference'}</td></tr>`).join('');
  $('batchResults').innerHTML = `
    <p class="muted">Each seat played ${per} games with each style while the other seats kept theirs. Win rate per style:</p>
    <table><thead><tr><th>Seat</th>${styles.map(st => `<th class="num">${esc(STYLES[st])}</th>`).join('')}<th>Best</th></tr></thead><tbody>${rows}</tbody></table>
    ${partial ? '' : '<p><button class="btn primary" id="btnApplyStyles">Use the best styles</button> <span class="muted">Small samples are noisy; run more games for a firmer answer.</span></p>'}`;
  $('btnApplyStyles')?.addEventListener('click', () => {
    seats.forEach((s, i) => { if (best[i]) s.style = best[i]; });
    persist();
    renderSeats();
    $('batchStatus').textContent = 'Styles saved. They apply from the next new game.';
  });
}

// Batch games on every CPU core (item 170): batchworker.js plays a list of seeds per worker; each game depends only on
// its seed and the learned tables taken at the start, so the totals are the same with any number of cores
async function plainBatch(n, status) {
  const stats = seats.map(s => ({ seat: s, wins: 0, place: 0, comboWins: 0, combos: 0, damage: 0, interaction: 0, styles: {}, cards: new Map() }));
  const reasons = {}, losses = {};
  // cEDH-style statistics: when games end, how much interaction gets cast, which combos land
  const meta = { winRounds: [], interaction: 0, combos: {} };
  let rounds = 0, played = 0, errors = 0;
  const tally = g => {
    played++;
    rounds += g.round;
    if (g.errors ?? g.logEntries.some(e => e.html.startsWith('Simulator error'))) errors++;
    const why = g.winReason || 'draw';
    reasons[why] = (reasons[why] || 0) + 1;
    if (g.winner) meta.winRounds.push(g.round);
    for (const c of g.comboLog) {
      const m = meta.combos[c.label] ||= { tried: 0, landed: 0, won: 0 };
      m.tried++;
      if (c.landed) { m.landed++; if (g.winner?.idx === c.p) m.won++; }
    }
    g.players.forEach((p, i) => {
      const st = stats[i];
      meta.interaction += p.stats.interaction || 0;
      st.interaction = (st.interaction || 0) + (p.stats.interaction || 0);
      st.place += p.place || 4;
      st.combos += p.stats.combos;
      st.damage += p.stats.damage;
      st.styles[p.style] = 1;
      if (g.winner === p) { st.wins++; if (p.stats.combos) st.comboWins++; }
      // Which cards show up in this deck's wins
      for (const name of p.castNames) {
        const c = st.cards.get(name) || { games: 0, wins: 0 };
        c.games++;
        if (g.winner === p) c.wins++;
        st.cards.set(name, c);
      }
      if (p.lost) {
        // Group "21 combat damage from Atraxa" and "X won with A + B" into general reasons
        const r = p.lossReason.replace(/ from .*$/, '').replace(/^.* won with .*$/, "an opponent's combo");
        losses[r] = (losses[r] || 0) + 1;
      }
    });
    $('batchBar').style.width = `${(played / n) * 100}%`;
    status(`${played} / ${n} games`);
    if (played % 2 === 0 || played === n) renderBatch(stats, reasons, losses, played, rounds, errors, meta);
  };
  const seed0 = $('batchSeed').value.trim() ? (+$('batchSeed').value >>> 0) : Math.floor(Math.random() * 2 ** 31);
  const seeds = Array.from({ length: n }, (_, k) => (seed0 + k * 7919) >>> 0);
  /** @type {boolean} */
  let viaWorkers = typeof Worker === 'function';
  if (viaWorkers) {
    const decks = seats.map(x => x.deck), styles = seats.map(seatStyle), names = seats.map(x => x.name || 'Player'), colors = seats.map(x => x.color);
    try { viaWorkers = await runOnCores(seeds.map(seed => ({ seed, format: formatKey, decks, styles, names, colors })), r => { if (!r.over) return; const g = gameFromSummary(r, decks); recordGame(g); tally(g); }, { cores: +$('batchCores').value, stop: () => batchStop }); }
    catch (e) { console.warn('batch workers failed, playing here instead', e); viaWorkers = false; }
  }
  // (no workers, or they failed: the same seeds on this page)
  if (!viaWorkers) for (let k = played; k < n && !batchStop; k++) {
    const g = await quickGame(seats.map(seatStyle), seeds[k]);
    if (!g) break;
    tally(g);
    await sleep(0);
  }
  renderBatch(stats, reasons, losses, played, rounds, errors, meta);
  status(batchStop ? `Stopped after ${played} games` : `Done: ${played} games`);
  if (played) for (const st of stats) lastCardStats.set(st.seat.deck.deckName, { base: st.wins / played, played, cards: st.cards });
}

// Cards whose games this deck wins much more (or less) often than its overall win rate
function cardReport(st, played) {
  const base = st.wins / played;
  const min = Math.max(3, Math.round(played * 0.1));
  const rows = [...st.cards.entries()].filter(([, c]) => c.games >= min)
    .map(([name, c]) => ({ name, games: c.games, rate: c.wins / c.games, lift: c.wins / c.games - base }));
  if (rows.length < 4) return '<p class="muted">Not enough games yet to rank cards.</p>';
  const li = r => `<li><span class="cn">${esc(r.name)}</span>: won ${Math.round(r.rate * 100)}% of ${r.games} games where it was cast (${r.lift >= 0 ? '+' : ''}${Math.round(r.lift * 100)} points)</li>`;
  const sorted = rows.sort((a, b) => b.lift - a.lift);
  return `<div class="cardrep"><div><h4>Shows up in wins</h4><ul>${sorted.slice(0, 5).map(li).join('')}</ul></div>
    <div><h4>Wins least often</h4><ul>${sorted.slice(-5).reverse().map(li).join('')}</ul></div></div>`;
}

function metaStats(meta, played) {
  if (!meta) return '';
  const w = [...meta.winRounds].sort((a, b) => a - b);
  const avg = w.length ? w.reduce((a, b) => a + b, 0) / w.length : 0;
  const median = w.length ? w[Math.floor(w.length / 2)] : 0;
  const fast = w.filter(r => r <= 4).length;
  const combos = Object.entries(meta.combos).sort((a, b) => b[1].tried - a[1].tried).slice(0, 10);
  return `<h3>Game speed and interaction</h3>
    <ul><li>Average win on round <b>${avg.toFixed(1)}</b> (median ${median})${w.length ? `; ${Math.round((fast / w.length) * 100)}% of wins by round 4` : ''}</li>
      <li><b>${(meta.interaction / played).toFixed(1)}</b> interaction spells per game (counters, removal, bounce, wipes, Silence effects): ${(meta.interaction / played / 4).toFixed(1)} per player</li>
      <li>${w.length < played ? `${played - w.length} game${played - w.length === 1 ? '' : 's'} ended without a winner` : 'Every game had a winner'}</li></ul>
    ${combos.length ? `<h3>Combos</h3><table><thead><tr><th>Combo</th><th class="num">Attempts</th><th class="num">Landed</th><th class="num">Won the game</th></tr></thead><tbody>
      ${combos.map(([label, m]) => `<tr><td>${esc(label)}</td><td class="num">${m.tried}</td><td class="num">${m.landed} (${Math.round((m.landed / m.tried) * 100)}%)</td><td class="num">${m.won}</td></tr>`).join('')}</tbody></table>
      <p class="muted">An attempt that didn't land was countered, had a piece removed, or ran out of mana.</p>` : ''}`;
}

function renderBatch(stats, reasons, losses, played, rounds, errors, meta) {
  if (!played) { $('batchResults').innerHTML = ''; return; }
  const rows = [...stats].sort((a, b) => b.wins - a.wins).map(st => {
    const pct = (st.wins / played) * 100;
    return `<tr style="--pc:${st.seat.color}">
      <td><span class="dot"></span>${esc(st.seat.name)}</td>
      <td title="${esc(st.seat.deck.deckName)}">${esc(st.seat.deck.deckName.slice(0, 34))}</td>
      <td>${Object.keys(st.styles).map(k => STYLES[k] || k).join(', ')}</td>
      <td class="num">${st.wins}</td>
      <td><span class="bar" style="width:${Math.max(2, pct * 1.2)}px"></span>${pct.toFixed(0)}%</td>
      <td class="num">${(st.place / played).toFixed(2)}</td>
      <td class="num">${st.comboWins}</td>
      <td class="num">${Math.round(st.damage / played)}</td>
    </tr>`;
  }).join('');
  const list = obj => Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `<li>${esc(k)}: <b>${v}</b></li>`).join('');
  $('batchResults').innerHTML = `
    <table>
      <thead><tr><th>Seat</th><th>Deck</th><th>Style</th><th class="num">Wins</th><th>Win rate</th><th class="num">Avg place</th><th class="num">Combo wins</th><th class="num">Dmg / game</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="muted">${played} games · average length ${(rounds / played).toFixed(1)} rounds${errors ? ` · ${errors} hit a simulator error` : ''}</p>
    ${metaStats(meta, played)}
    <h3>How games were won</h3><ul>${list(reasons)}</ul>
    <h3>How players were eliminated</h3><ul>${list(losses)}</ul>
    <h3>Card performance</h3>
    <p class="muted">Compared with each deck's overall win rate. Cards cast in fewer than ${Math.max(3, Math.round(played * 0.1))} games aren't ranked. This shows correlation, not cause.</p>
    ${stats.map(st => `<details style="--pc:${st.seat.color}"><summary><span class="dot"></span>${esc(st.seat.name)}: ${esc(st.seat.deck.deckName)}</summary>${cardReport(st, played)}</details>`).join('')}`;
}

// ---------- deck viewer: curve, colors, types, what the simulator understands, batch suggestions
const lastCardStats = new Map(); // deck name → { base, played, cards } from the latest batch run
$('seats').addEventListener('click', e => {
  const b = e.target.closest('.sview, .sedit');
  if (b) (b.classList.contains('sedit') ? openEditor : i => showDeck(seats[i]))(+b.dataset.i);
});
$('btnDeckClose').addEventListener('click', () => { $('deckModal').hidden = true; });

// ---------- deck editor: change a seat's list and re-test straight away
let editSeat = null;
function openEditor(i) {
  const s = seats[i];
  editSeat = i;
  $('editTitle').textContent = `Edit deck: ${s.deck?.deckName || s.name}`;
  $('editText').value = s.deck ? deckText(s.deck) : s.source;
  $('editName').value = s.deck?.deckName || '';
  $('editStatus').textContent = '';
  editCount();
  $('editModal').hidden = false;
}
function editCount() {
  const n = parseText($('editText').value, { commander: fmt().commander }).entries.filter(e => !e.side).reduce((a, e) => a + e.qty, 0);
  const f = fmt();
  const off = f.exact ? n !== f.deck : n < f.deck;
  $('editCount').textContent = `${n} cards${off ? ` (${f.name} decks have ${f.exact ? 'exactly' : 'at least'} ${f.deck})` : ''}${f.sideboard ? '. Put sideboard cards under a "Sideboard" heading' : ''}.`;
}
$('editText').addEventListener('input', editCount);
$('btnEditClose').addEventListener('click', () => { $('editModal').hidden = true; });
// Card names as you type, from Scryfall's free autocomplete
let suggestTimer;
$('editSearch').addEventListener('input', e => {
  clearTimeout(suggestTimer);
  const q = e.target.value.trim();
  if (q.length < 3) return;
  suggestTimer = setTimeout(async () => {
    try { $('editSuggest').innerHTML = (await sf(`/cards/autocomplete?q=${encodeURIComponent(q)}`)).data.slice(0, 15).map(n => `<option value="${esc(n)}">`).join(''); } catch { /* offline: type the full name */ }
  }, 250);
});
function addCard() {
  const name = $('editSearch').value.trim();
  if (!name) return;
  const lines = $('editText').value.split('\n');
  // Add under the "Deck" heading if there is one, otherwise at the end
  const at = lines.findIndex(l => /^\s*(deck|main ?deck|mainboard)\s*$/i.test(l));
  if (at >= 0) lines.splice(at + 1, 0, `1 ${name}`); else lines.push(`1 ${name}`);
  $('editText').value = lines.join('\n');
  $('editSearch').value = '';
  editCount();
  $('editStatus').textContent = `Added ${name}.`;
}
$('btnEditAdd').addEventListener('click', addCard);
$('editSearch').addEventListener('keydown', e => { if (e.key === 'Enter') addCard(); });
async function applyEdit() {
  if (editSeat == null) return false;
  const s = seats[editSeat];
  s.source = $('editText').value;
  s.deck = null;
  persist();
  try {
    await loadSeatDeck(s, msg => { $('editStatus').textContent = msg; });
    $('editStatus').textContent = `Applied: ${s.deck.deckName}${s.deck.warnings.length ? ` (${s.deck.warnings[0]})` : ''}`;
    renderSeats();
    return true;
  } catch (err) {
    $('editStatus').textContent = `Couldn't load the list: ${err.message}`;
    return false;
  }
}
$('btnEditApply').addEventListener('click', applyEdit);
$('btnEditTest').addEventListener('click', async () => {
  if (!(await applyEdit())) return;
  $('editModal').hidden = true;
  // Every seat needs a deck before a batch can run
  if (game && !clock.paused) togglePlay();
  $('batchCount').value = '10';
  $('batchModal').hidden = false;
  runBatch(false);
});
$('btnEditSave').addEventListener('click', async () => {
  const name = $('editName').value.trim() || seats[editSeat]?.deck?.deckName || 'My deck';
  try { $('editStatus').textContent = `Saved to your library as "${await saveDeck(name, $('editText').value)}".`; } catch (err) { $('editStatus').textContent = `Couldn't save: ${err.message}`; }
});

// ---------- puzzles: a set board and one turn to win
// Puzzle of the day (item 165): positions from AI games where the player to move won that turn, each checked by the
// engine (tools/dailypuzzles.mjs); the date picks one, the same for everybody on that day
let daily = null;
const dayNumber = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
async function dailyPuzzle() {
  try { daily ||= await (await fetch('data/daily-puzzles.json')).json(); } catch { return null; }
  const list = daily?.puzzles || [];
  return list.length ? list[dayNumber() % list.length] : null;
}
async function renderDaily() {
  const pz = await dailyPuzzle();
  const box = $('puzzleDaily');
  if (!box) return;
  if (!pz) { box.innerHTML = ''; return; }
  const rec = store('ct.daily') || {};
  const today = rec[dayNumber()];
  const streak = (() => { let n = 0; for (let d = dayNumber(); rec[d] === 'solved'; d--) n++; return n; })();
  box.innerHTML = `<div class="standing daily" style="--pc:#e8d44d"><div class="meta"><b>Puzzle of the day</b> ${today === 'solved' ? '✔ solved' : ''}<br>${esc(pz.name)} · ${pz.players.length} players · ${esc(pz.hint || '')}<br><span class="muted">A real position from an AI game, checked to have a win. Streak: ${streak} day${streak === 1 ? '' : 's'}.</span></div><button class="btn small primary" id="btnDaily">Play</button></div>`;
  $('btnDaily').addEventListener('click', async () => {
    try {
      await startPuzzle({ ...pz, goal: 'win this turn' }, {
        after: g => {
          const won = g.winner === g.players[0];
          const r = store('ct.daily') || {};
          if (won) r[dayNumber()] = 'solved'; else if (!r[dayNumber()]) r[dayNumber()] = 'tried';
          store('ct.daily', r);
          checkBadges();
          return { html: won ? '✔ <b>Puzzle of the day solved.</b> A new one comes tomorrow.' : 'Not this time. The position is the same all day: try again.', buttons: [{ label: 'Back to the puzzles', primary: true, fn: () => { renderPuzzles(); $('puzzleModal').hidden = false; } }], noRematch: false };
        },
      });
    } catch (err) { $('puzzleStatus').textContent = `Couldn't open the puzzle: ${err.message}`; }
  });
}
function renderPuzzles() {
  renderDaily();
  $('puzzleList').innerHTML = BUILT_IN.map((pz, i) => `<div class="standing" style="--pc:${SEAT_COLORS[i % 4]}"><div class="meta"><b>${esc(pz.name)}</b><br>${esc(pz.hint || pz.goal)}</div><button class="btn small primary" data-pz="${i}">Play</button></div>`).join('');
}
// extra: newGame options (a lesson's coach and after step, a chapter's); say: where to show progress
async function startPuzzle(pz, extra = {}, say = t => { $('puzzleStatus').textContent = t; }) {
  if (!validPuzzle(pz)) throw new Error("That isn't a Spellbook Table puzzle");
  const format = isFormat(pz.format) ? pz.format : 'commander';
  const decks = [];
  for (const [i, spec] of pz.players.entries()) {
    say(`Loading ${spec.name || `player ${i + 1}`}'s cards…`);
    decks.push(await loadDeck(puzzleDeckText(spec), () => {}, { format }));
  }
  say('');
  for (const id of ['puzzleModal', 'setup', 'learnModal', 'storyModal']) if ($(id)) $(id).hidden = true;
  match = null;
  newGame({ puzzle: pz, puzzleDecks: decks, noLearning: true, format, ...extra });
}
$('btnPuzzles').addEventListener('click', () => { renderPuzzles(); $('puzzleModal').hidden = false; });
$('btnPuzzleClose').addEventListener('click', () => { $('puzzleModal').hidden = true; });
$('puzzleList').addEventListener('click', e => {
  const b = e.target.closest('[data-pz]');
  if (b) startPuzzle(BUILT_IN[+b.dataset.pz]).catch(err => { $('puzzleStatus').textContent = `Couldn't start it: ${err.message}`; });
});
$('btnPuzzleLoad').addEventListener('click', () => $('puzzleFile').click());
// ---------- Puzzle editor (item 744, puzzleedit.js): build a board by clicks, try it, save it as a file or a challenge link
initPuzzleEditor({ $, startPuzzle, download, getGame: () => game, challenge: async pz => challengeLink(await encodeChallenge({ puzzle: pz })) });
$('puzzleFile').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try { const pz = cleanPuzzle(JSON.parse(await file.text())); if (!pz) throw new Error("that isn't a Spellbook Table puzzle"); await startPuzzle(pz); } catch (err) { $('puzzleStatus').textContent = `Couldn't load it: ${err.message}`; }
});
// The whole game as one web page that plays it back anywhere (re-simulated from its seed and answers)
$('btnShareReplay').addEventListener('click', async () => {
  if (!setup) return;
  const b = $('btnShareReplay');
  b.disabled = true;
  try {
    const html = await buildReplayHtml(setup, t => { $('tlLabel').textContent = t; });
    download(`commander-replay-${stamp()}.html`, html, 'text/html');
    $('tlLabel').textContent = 'Replay page saved: open it in any browser, or send it to someone';
  } catch (err) {
    $('tlLabel').textContent = `Couldn't build the replay page: ${err.message}`;
  }
  b.disabled = false;
});
$('btnSavePuzzle').addEventListener('click', async () => {
  if (!game) return;
  const name = await askUser('Name this puzzle', { title: 'Save board as puzzle', input: `Board from turn ${game.turn}`, confirm: 'Save' });
  if (name == null) return;
  download(`commander-puzzle-${stamp()}.json`, JSON.stringify(boardToPuzzle(game, name), null, 1));
});

// ---------- draft and sealed pods
// duel: one on one, best of three (Limited format: 40 cards, 20 life, the rest of the pool as sideboard);
// otherwise a four-player Commander pod. Packs come from a set (Scryfall) or from a saved cube.
const LIM = { pool: [], pools: [], chosen: new Set(), commander: null, colors: null, set: '', label: '', duel: true, /** @type {number[]} */ friends: [] };
$('limSet').innerHTML = SUGGESTED_SETS.map(([c, n]) => `<option value="${c}">${esc(n)} (${c.toUpperCase()})</option>`).join('');
$('btnLimited').addEventListener('click', () => { renderCubes(); $('limitedModal').hidden = false; });
$('btnLimitedClose').addEventListener('click', () => { $('limitedModal').hidden = true; });
const limCard = (c, cls = '') => `<div class="lim-card ${cls}" data-name="${esc(c.name)}" title="${esc(c.name)}">${c.imgNormal || c.imgSmall ? `<img decoding="async" src="${esc(c.imgNormal || c.imgSmall)}" alt="${esc(c.name)}" loading="lazy">` : ''}<span class="lim-name">${esc(c.name)}</span></div>`;

// Saved cubes (kept in the game folder's browser profile): { name, cards: [names], source }
const cubes = () => store('ct.cubes') || [];
function renderCubes(sel) {
  const list = cubes();
  $('limCube').innerHTML = list.map((c, i) => `<option value="${i}" ${c.name === sel ? 'selected' : ''}>${esc(c.name)} (${c.cards.length} cards)</option>`).join('') || '<option value="">(no saved cubes yet)</option>';
}
document.querySelectorAll('input[name="limSource"]').forEach(r => r.addEventListener('change', () => {
  const cube = document.querySelector('input[name="limSource"]:checked').value === 'cube';
  $('limSetWrap').hidden = cube; $('limCubeWrap').hidden = !cube; $('limCubeAdd').hidden = !cube;
  renderCubes();
}));
$('btnCubeSave').addEventListener('click', async () => {
  const say = t => { $('limStatus').textContent = t; };
  const link = $('cubeLink').value.trim();
  let text = $('cubeText').value;
  let name = $('cubeName').value.trim();
  try {
    if (link) {
      // CubeCobra's public plain-text list, through the local server (CubeCobra doesn't allow browser requests)
      const id = (link.match(/cubecobra\.com\/cube\/(?:list|overview|playtest|about|api\/cubelist)\/([^/?#\s]+)/i) || [, link.match(/^[\w-]+$/) ? link : null])[1];
      if (!id) throw new Error('That isn\'t a CubeCobra link or cube ID.');
      say(`Downloading cube ${id} from CubeCobra…`);
      const r = await fetch('/api/fetch?url=' + encodeURIComponent(`https://cubecobra.com/cube/api/cubelist/${encodeURIComponent(id)}`));
      if (!r.ok) throw new Error(r.status === 404 ? 'CubeCobra doesn\'t know that cube.' : `CubeCobra answered ${r.status}.`);
      text = await r.text();
      if (/<html/i.test(text)) throw new Error('CubeCobra sent a web page instead of a card list.');
      name ||= id;
    }
    const names = [...new Set(cubeNames(text))];
    if (names.length < 45) throw new Error(`A cube needs at least 45 different cards (this one has ${names.length}).`);
    name ||= `Cube of ${names.length}`;
    const list = cubes().filter(c => c.name !== name);
    list.push({ name, cards: names, source: link || 'pasted' });
    store('ct.cubes', list);
    renderCubes(name);
    $('cubeLink').value = ''; $('cubeText').value = ''; $('cubeName').value = '';
    say(`Saved "${name}" (${names.length} cards).`);
  } catch (err) { say(`Couldn't save the cube: ${err.message}`); }
});
$('btnCubeDelete').addEventListener('click', () => {
  const list = cubes();
  const i = +$('limCube').value;
  if (!list[i]) return;
  const [gone] = list.splice(i, 1);
  store('ct.cubes', list);
  renderCubes();
  $('limStatus').textContent = `Removed "${gone.name}".`;
});
// A cube's cards from Scryfall (by name; cards it doesn't know are skipped and reported)
async function cubePool(cube, say) {
  say(`Loading ${cube.cards.length} cube cards from Scryfall…`);
  const { cards, key } = await fetchCollection(cube.cards.map(name => ({ name })), (a, b) => say(`Loading cube cards ${a}/${b}…`));
  const pool = cube.cards.map(name => cards.get(key({ name }))).filter(Boolean);
  const missing = cube.cards.length - pool.length;
  return { pool, note: missing ? ` (${missing} card name${missing === 1 ? '' : 's'} Scryfall didn't know were left out)` : '' };
}

$('btnLimitedGo').addEventListener('click', async () => {
  const mode = document.querySelector('input[name="limMode"]:checked').value;
  const fromCube = document.querySelector('input[name="limSource"]:checked').value === 'cube';
  LIM.duel = document.querySelector('input[name="limPlay"]:checked').value === 'duel';
  // Friends in the lobby draft in the same pod (item 136): the seats after yours that a friend plays online
  LIM.friends = lobbyOpen && room.code ? room.seats.filter(i => i > 0 && i < 4 && seats[i]?.style === 'remote') : [];
  const say = t => { $('limStatus').textContent = t; };
  $('btnLimitedGo').disabled = true;
  $('limitedFoot').hidden = true;
  $('limitedBody').innerHTML = '';
  try {
    let pool, packFn, note = '';
    if (fromCube) {
      const cube = cubes()[+$('limCube').value];
      if (!cube) throw new Error('Save a cube first (a CubeCobra link or a pasted list).');
      ({ pool, note } = await cubePool(cube, say));
      // Every card at most once per draft: packs are dealt from the shuffled cube
      let deal = null;
      packFn = (p, rand) => (deal ||= cubePacker(p, rand))();
      await loadRatings('cube');   // (no ratings for cubes: clears the last set's)
      const need = 4 * (mode === 'sealed' ? 6 : 3) * 15;
      if (pool.length < need) note += ` · the cube has ${pool.length} cards, fewer than the ${need} this needs, so the last packs are short`;
      LIM.set = 'cube'; LIM.label = cube.name;
    } else {
      const code = ($('limCode').value.trim() || $('limSet').value).toLowerCase();
      pool = await setPool(code, say);
      // Real pack contents from MTGJSON's booster sheets when it has them (Commander pods still get a
      // legendary creature in every pack); otherwise the fixed layout
      const sheets = await boosterData(code, say);
      packFn = sheets ? await boosterPacker(sheets, pool, { legend: !LIM.duel }) : makePack;
      const ratings = await loadRatings(code);
      note = (sheets ? ` (packs as in real ${sheets.name.replace(/\s*boosters?\b.*$/i, '').replace(/ (Play|Draft|Set)$/, m => m.toLowerCase())} boosters, from MTGJSON)` : ' (MTGJSON has no booster contents for this set, so packs are 1 rare, 1 legend, 3 uncommons and 9 commons)')
        + (ratings ? ` · AI picks use card win rates from 17Lands public data (${numText(ratings.games)} games, CC BY 4.0)` : '');
      LIM.set = code; LIM.label = code.toUpperCase();
    }
    const seed = Math.floor(Math.random() * 2 ** 32);
    if (mode === 'sealed') {
      LIM.pools = sealedPools(pool, 4, seed, packFn);
    } else {
      // You pick by clicking a card in each pack; friends in the lobby pick on their own page (item 136); the AI drafters
      // pick for the other seats
      const friends = LIM.friends;
      const hostPick = (seat, pack, picks) => new Promise(res => {
        say(`Pick a card (${picks.length} picked so far)`);
        $('limitedBody').innerHTML = `<p class="muted">Click the card you want. The rest of the pack goes to the next player.</p><div class="lim-grid">${pack.map(c => limCard(c)).join('')}</div>
          ${picks.length ? `<p class="muted">Your picks: ${picks.map(c => esc(c.name)).join(', ')}</p>` : ''}`;
        $('limitedBody').onclick = e => { const el = e.target.closest('.lim-card'); if (!el) return; $('limitedBody').onclick = null; res(pack.find(c => c.name === el.dataset.name)); };
      });
      LIM.pools = await runDraft(pool, 4, seed, s => s === 0 || friends.includes(s), (seat, pack, picks) => (seat === 0 ? hostPick(seat, pack, picks)
        : askDraftPick(room, seat, pack, picks, `${LIM.label} draft, pick ${picks.length + 1}`)), say, packFn);
    }
    LIM.pool = LIM.pools[0];
    if (LIM.duel) {
      const auto = buildLimited(LIM.pool);
      LIM.colors = auto.colors;
      LIM.commander = null;
      LIM.chosen = new Set(auto.cards.map(c => c.name));
      say(`Your pool: ${LIM.pool.length} cards${note}. Click cards to add or remove them, choose your colors, or use Auto-build. The rest of the pool is your sideboard.`);
    } else {
      const auto = buildDeck(LIM.pool);
      LIM.commander = auto?.commander || null;
      LIM.chosen = new Set(auto ? auto.cards.map(c => c.name) : []);
      say(`Your pool: ${LIM.pool.length} cards${note}. Click cards to add or remove them, pick your commander, or use Auto-build.${LIM.commander ? '' : ' Your pool has no legendary creature, so it can only be played one on one.'}`);
    }
    renderLimited();
  } catch (err) {
    say(`Couldn't open packs: ${err.message}`);
  }
  $('btnLimitedGo').disabled = false;
});
// Color choices for one-on-one decks: the five colors and the ten pairs
const COLOR_CHOICES = (() => {
  const C = ['W', 'U', 'B', 'R', 'G'];
  const out = C.map(c => [c]);
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) out.push([C[i], C[j]]);
  return out;
})();
function renderLimited() {
  $('limCommanderWrap').hidden = LIM.duel;
  $('limColorsWrap').hidden = !LIM.duel;
  let legal;
  if (LIM.duel) {
    $('limColors').innerHTML = COLOR_CHOICES.map(cs => `<option value="${cs.join('')}" ${cs.join('') === (LIM.colors || []).join('') ? 'selected' : ''}>${cs.map(c => ({ W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green' })[c]).join('-')}</option>`).join('');
    // Any card can go in (splashes are your call); the colors only steer Auto-build and the basic lands
    legal = () => true;
  } else {
    const legends = LIM.pool.filter(c => /legendary/i.test(c.typeLine) && /creature/i.test(c.typeLine));
    $('limCommander').innerHTML = legends.map(c => `<option ${c === LIM.commander ? 'selected' : ''}>${esc(c.name)}</option>`).join('') || '<option>(no legendary creature)</option>';
    const ci = LIM.commander?.colorIdentity || [];
    legal = c => (c.colorIdentity || []).every(col => ci.includes(col));
  }
  const sorted = [...LIM.pool].sort((a, b) => Number(LIM.chosen.has(b.name)) - Number(LIM.chosen.has(a.name)) || (a.cmc || 0) - (b.cmc || 0));
  $('limitedBody').innerHTML = `<div class="lim-grid">${sorted.map(c => limCard(c, c === LIM.commander ? 'cmdr' : LIM.chosen.has(c.name) ? 'on' : legal(c) ? '' : 'off')).join('')}</div>`;
  $('limitedBody').onclick = e => {
    const el = e.target.closest('.lim-card');
    if (!el) return;
    const c = LIM.pool.find(x => x.name === el.dataset.name);
    if (!c || c === LIM.commander || !legal(c)) return;
    if (LIM.chosen.has(c.name)) LIM.chosen.delete(c.name); else LIM.chosen.add(c.name);
    renderLimited();
  };
  $('limCount').textContent = LIM.duel
    ? `${LIM.chosen.size} cards chosen; ${Math.max(0, DECK_SIZE - LIM.chosen.size)} basic lands will be added; ${LIM.pool.length - LIM.chosen.size} in the sideboard`
    : `${LIM.chosen.size} cards chosen + commander; ${Math.max(0, DECK_SIZE - 1 - LIM.chosen.size)} basic lands will be added`;
  $('btnLimSeat').disabled = !LIM.duel && !LIM.commander;
  $('limitedFoot').hidden = false;
}
$('limCommander').addEventListener('change', e => {
  LIM.commander = LIM.pool.find(c => c.name === e.target.value) || LIM.commander;
  const ci = LIM.commander.colorIdentity || [];
  for (const n of [...LIM.chosen]) { const c = LIM.pool.find(x => x.name === n); if (!c || c === LIM.commander || !(c.colorIdentity || []).every(col => ci.includes(col))) LIM.chosen.delete(n); }
  renderLimited();
});
$('limColors').addEventListener('change', e => {
  LIM.colors = [...e.target.value];
  LIM.chosen = new Set(buildLimited(LIM.pool, LIM.colors).cards.map(c => c.name));
  renderLimited();
});
$('btnLimAuto').addEventListener('click', () => {
  if (LIM.duel) LIM.chosen = new Set(buildLimited(LIM.pool, LIM.colors).cards.map(c => c.name));
  else { const d = buildDeck(LIM.pool, LIM.commander); if (d) LIM.chosen = new Set(d.cards.map(c => c.name)); }
  renderLimited();
});
$('btnLimSeat').addEventListener('click', () => {
  const label = LIM.label;
  if (LIM.duel) {
    // One on one in the Limited format: your deck in seat 1, the strongest AI drafter's deck in seat 2
    const cards = LIM.pool.filter(c => LIM.chosen.has(c.name));
    const colors = LIM.colors?.length ? LIM.colors : buildLimited(LIM.pool).colors;
    setFormat('limited', { quiet: true });
    prefs.bestOf = 3; store('ct.prefs', prefs); syncFormatUI();
    seats[0].source = limitedText({ cards, colors }, LIM.pool, `${label} ${colors.join('')}`);
    seats[0].deck = null;
    const rivals = LIM.pools.slice(1).map(p => ({ p, d: buildLimited(p) })).map(x => ({ ...x, v: x.d.cards.reduce((a, c) => a + (c.fx.type.land ? 0 : 1), 0) }));
    // (a friend who drafted in seat 2 plays their own pool, auto-built; they can sideboard between games)
    const friend = LIM.friends?.includes(1);
    const rival = friend ? rivals[0] : rivals.sort((a, b) => b.v - a.v)[0];
    Object.assign(seats[1], { source: limitedText(rival.d, rival.p, `${label} ${rival.d.colors.join('')} (${friend ? seats[1].name || 'friend' : 'AI'})`), deck: null, style: ['human', 'remote'].includes(seats[1].style) ? seats[1].style : 'auto' });
    // A league for this pool (item 166): the other drafters' decks in turn, until 7 match wins or 3 losses
    startLeague(label, seats[0].source, rivals.map(x => limitedText(x.d, x.p, `${label} ${x.d.colors.join('')} (AI)`)), seats[1].source);
    persist();
    renderSeats();
    $('limitedModal').hidden = true;
    $('setupStatus').textContent = `Your ${label} deck is in seat 1 and ${friend ? `${seats[1].name}'s own draft (built automatically; they can sideboard between games)` : 'an AI drafter\'s deck from the same packs'} in seat 2, best of three with your pools as sideboards. Set seat 1 to "You play this seat" to play it, then click "Load decks & shuffle up".`;
    return;
  }
  if (!LIM.commander) return;
  const mine = { commander: LIM.commander, cards: LIM.pool.filter(c => LIM.chosen.has(c.name) && c !== LIM.commander).slice(0, DECK_SIZE - 1) };
  setFormat('commander', { quiet: true });
  seats[0].source = limitedDeckText(mine, `${label} pod: ${LIM.commander.name}`);
  seats[0].deck = null;
  for (let i = 1; i < 4; i++) {
    const d = buildDeck(LIM.pools[i]);
    if (!d) continue;
    Object.assign(seats[i], { source: limitedDeckText(d, `${label} pod: ${d.commander.name}`), deck: null, style: ['human', 'remote'].includes(seats[i].style) ? seats[i].style : 'auto' });
  }
  persist();
  renderSeats();
  $('limitedModal').hidden = true;
  $('setupStatus').textContent = `Your ${label} deck is in seat 1 and the other drafters' decks from the same packs in the others${LIM.friends?.length ? ' (friends play the pools they drafted, built automatically)' : ''}. Set seat 1 to "You play this seat" if you want to play it, then click "Load decks & shuffle up".`;
});

// ---------- deck library (data\decks)
let libraryDecks = [];
async function renderLibrary() {
  const body = $('libraryBody');
  if (!body.children.length) body.innerHTML = loadingRows(5);
  try { libraryDecks = await listDecks(); } catch (err) {
    $('libraryStatus').textContent = err.message;
    body.innerHTML = errorBox("Couldn't read the deck library", `${err.message}. Decks are files in the game folder's data\\decks; the game has to be started from Spellbook Table for it to read them.`);
    body.querySelector('[data-retry]')?.addEventListener('click', () => renderLibrary());
    return;
  }
  // Folders, tags, notes, colors and bracket (item 148) come from each list's About section
  for (const d of libraryDecks) { d.meta = deckMeta(d.text); d.cmdrs = commandersOf(d.text); }
  // (Round 12, items 2274, 2292, 2293) the tabs and their counts: your decks, the built-in Explore shelf, drafted decks, saved
  const explore = await exploreEntries();
  $('libTabMine').textContent = String(libraryDecks.length);
  $('libTabExplore').textContent = String(explore.length);
  $('libTabDrafts').textContent = String(libraryDecks.filter(d => d.meta.folder === 'Drafts').length);
  $('libTabSaved').textContent = String(savedDecks().length);
  document.querySelectorAll('#libTabs [data-lt]').forEach(b => b.classList.toggle('on', /** @type {HTMLElement} */ (b).dataset.lt === libTab));
  if (libTab === 'explore') { renderShelves14(explore); return; }
  if (libTab === 'saved') { renderLibShelf(savedDecks().map(x => ({ name: x.name, source: x.text, note: x.from ? `from ${x.from}` : '', saved: true, by: builderInitials(x.from) }))); return; }
  const folders = [...new Set(libraryDecks.map(d => d.meta.folder).filter(Boolean))].sort();
  const fsel = $('libFolder'), keep = fsel.value;
  fsel.innerHTML = `<option value="">All folders</option>${folders.map(f => `<option value="${esc(f)}" ${f === keep ? 'selected' : ''}>${esc(f)}</option>`).join('')}<option value="-" ${keep === '-' ? 'selected' : ''}>No folder</option>`;
  const q = $('librarySearch').value.trim().toLowerCase();
  // (search: name, commander, tags, notes, folder, colors like "wub", "bracket 3" or "b3", or any card)
  const hay = d => `${d.name} ${d.cmdrs.join(' ')} ${d.meta.tags.join(' ')} ${d.meta.notes} ${d.meta.folder} ${d.meta.colors.toLowerCase()} ${d.meta.bracket ? `bracket ${d.meta.bracket} b${d.meta.bracket}` : ''} ${d.text}`.toLowerCase();
  const rows = (libTab === 'drafts' ? libraryDecks.filter(d => d.meta.folder === 'Drafts') : libraryDecks).filter(d => (!fsel.value || (fsel.value === '-' ? !d.meta.folder : d.meta.folder === fsel.value)) && (!q || q.split(/\s+/).every(w => hay(d).includes(w) || sameColors(w, d.meta.colors))));
  // (Round 12, item 2291) by name, or the most recently edited first
  if (/** @type {HTMLSelectElement} */ ($('libSort')).value === 'recent') rows.sort((a, b) => new Date(b.modified).getTime() - new Date(a.modified).getTime());
  $('libraryStatus').textContent = `${libraryDecks.length} saved deck${libraryDecks.length === 1 ? '' : 's'}`;
  body.innerHTML = rows.length ? `<table class="libtable"><thead><tr><th>Deck</th><th>Folder</th><th>Commander</th><th>Colors</th><th class="num">Bracket</th><th class="num">Cards</th><th>Saved</th><th>Load into seat</th><th></th></tr></thead><tbody>
    ${rows.map(d => `<tr data-name="${esc(d.name)}"><td><b>${esc(d.name)}</b>${d.meta.tags.map(t => ` <span class="libtag">${esc(t)}</span>`).join('')}${d.meta.notes ? `<div class="muted small">${esc(d.meta.notes)}</div>` : ''}</td>
      <td>${esc(d.meta.folder)}</td><td>${esc(d.cmdrs.join(' + '))}</td><td>${d.meta.colors ? symbolize([...d.meta.colors].map(x => `{${x}}`).join('')) : ''}</td><td class="num">${d.meta.bracket || ''}</td>
      <td class="num">${parseText(d.text).entries.filter(e => !e.side).reduce((a, e) => a + e.qty, 0)}${(() => { const pl = playsByDeck(savedGames()).get(d.name); return pl ? `<small class="muted plays14" title="Games played here and won">${pl.games}g ${pl.wins}w</small>` : ''; })()}</td><td>${esc(dayText(d.modified))}</td>
      <td class="seatpicks">${seats.map((s, i) => `<button class="btn small libseat" data-name="${esc(d.name)}" data-seat="${i}" style="--pc:${s.color}">${i + 1}</button>`).join('')}</td>
      <td class="libacts"><button class="btn small libinfo" data-name="${esc(d.name)}">Info</button><button class="btn small libcopy" data-name="${esc(d.name)}" title="A second deck with the same list">Copy</button><button class="btn small libfile" data-name="${esc(d.name)}" title="Save the list as a text file">Export</button>${d.cmdrs.length ? `<button class="btn small libtune" data-name="${esc(d.name)}" title="Open on the deck page: suggestions, goals, prices and read-outs">Tune</button>` : ''}<button class="btn small libhist" data-name="${esc(d.name)}" title="Earlier versions saved on this PC">History (${versions(d.name).length})</button><button class="btn small ghost libdel" data-name="${esc(d.name)}">Delete</button></td></tr>`).join('')}</tbody></table>`
    : libraryDecks.length ? emptyState('No decks match', 'Try fewer words, or choose All folders.') : emptyState('No saved decks yet', 'Build one in the deck builder, or use Edit on a loaded seat, then Save to library.');
}
// (Round 12, items 2292, 2293) Explore: the built-in decks (cEDH lists and official precons); Saved: decks you looked at and
// kept for later without copying them into your library (kept in the browser profile, at most 60)
let libTab = 'mine';
const SAVED12 = 'ct.savedDecks';
const savedDecks = () => (store(SAVED12) || []).filter(x => x && typeof x.text === 'string' && typeof x.name === 'string');
function keepSaved(name, text, from = '') { const l = savedDecks().filter(x => x.name !== name); l.unshift({ name: String(name).slice(0, 80), text: String(text).slice(0, 60000), from, at: Date.now() }); store(SAVED12, l.slice(0, 60)); }
let exploreCache = null;
async function exploreEntries() {
  if (exploreCache) return exploreCache;
  /** @type {any[]} */
  const out = CEDH_PRESETS.map(p => ({ name: p.name, source: p.list, note: 'cEDH list · bracket 5' }));
  for (const d of (await preconList().catch(() => [])).slice(0, 200)) out.push({ name: d.name, source: `precon:${d.file}`, note: 'Official precon · bracket 2', shelf: 'precon', bracket: 2, released: d.released || '', ub: preconIsUB({ name: d.name, setName: setsState().list.find(x => x.code === String(d.code || '').toLowerCase())?.name || '' }) });
  for (const x of out) if (!x.shelf) Object.assign(x, { shelf: 'cedh', bracket: 5 });
  return (exploreCache = out);
}
function renderLibShelf(list) {
  const q = $('librarySearch').value.trim().toLowerCase();
  const rows = list.filter(d => !q || `${d.name} ${d.note}`.toLowerCase().includes(q));
  $('libraryStatus').textContent = `${rows.length} deck${rows.length === 1 ? '' : 's'}`;
  $('libraryBody').innerHTML = rows.length ? `<table class="libtable"><thead><tr><th>Deck</th><th>About</th><th>Load into seat</th><th></th></tr></thead><tbody>${rows.map((d, i) => `<tr><td><b>${esc(d.name)}</b></td><td class="muted">${esc(d.note || '')}</td>
    <td class="seatpicks">${seats.map((s, k) => `<button class="btn small" data-shelf-seat="${k}" data-i="${i}" style="--pc:${s.color}">${k + 1}</button>`).join('')}</td>
    <td class="libacts"><button class="btn small" data-shelf="tune" data-i="${i}">Tune</button>${d.saved ? `<button class="btn small" data-shelf="copy" data-i="${i}" title="Save a copy in your library">Save to library</button><button class="btn small ghost" data-shelf="forget" data-i="${i}">Forget</button>` : `<button class="btn small ghost" data-shelf="keep" data-i="${i}" title="Keep it in Saved without copying it">Keep in Saved</button>`}</td></tr>`).join('')}</tbody></table>`
    : emptyState(libTab === 'saved' ? 'Nothing saved yet' : 'No decks match', libTab === 'saved' ? 'Decks you open from a share link, or keep from Explore, show here without being copied into your library.' : 'Try other words.');
  $('libraryBody').onclick = async e => {
    const b = /** @type {HTMLElement} */ (e.target).closest('[data-shelf], [data-shelf-seat]');
    if (!b) return;
    const d = rows[+(b.dataset.i || 0)];
    if (!d) return;
    if (b.dataset.shelfSeat != null) { const k = +b.dataset.shelfSeat; Object.assign(seats[k], { source: d.source, deck: null }); persist(); renderSeats(); $('libraryStatus').textContent = `${d.name} is in seat ${k + 1}.`; return; }
    const act = b.dataset.shelf;
    if (act === 'keep') { const text = d.source.startsWith('precon:') ? await preconText(d.source.slice(7)).catch(() => d.source) : d.source; keepSaved(d.name, text, 'Explore'); renderLibrary(); }
    else if (act === 'forget') { store(SAVED12, savedDecks().filter(x => x.name !== d.name)); renderLibrary(); }
    else if (act === 'copy') { try { const n = await saveDeck(d.name, d.source); $('libraryStatus').textContent = `Saved "${n}" to your library.`; } catch (err) { $('libraryStatus').textContent = `Couldn't save: ${err.message}`; } }
    else if (act === 'tune') { try { const deck = await loadDeck(d.source, () => {}, { format: 'commander' }); deck.deckName = d.name; wizard(deck); } catch (err) { $('libraryStatus').textContent = `Couldn't open it: ${err.message}`; } }
  };
}
$('libTabs').addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-lt]'); if (!b) return; libTab = b.dataset.lt || 'mine'; $('libraryBody').onclick = null; renderLibrary(); });
$('libSort').addEventListener('change', () => renderLibrary());
// (Round 12, items 2331 to 2342) Explore as shelves of deck tiles: official precons (newest first, "new" for the last
// 60 days, crossovers marked), cEDH lists, decks you kept, and the decks played most here; See all with filters, and
// Surprise me. A tile's budget word appears once the deck has been priced on the deck page this session.
/** @type {Map<string, number>} deck name → estimated price, this session only (never saved) */
const deckTotals14 = new Map();
let shelfAll14 = '';
function renderShelves14(explore) {
  const hist = savedGames();
  const plays = playsByDeck(hist);
  const tile = d => { const pl = plays.get(d.name); const bw = budgetWord(deckTotals14.get(d.name) ?? null); return `<div class="tile14" data-n="${esc(d.name)}"><b>${esc(d.name)}</b>
    <small class="muted">${d.bracket ? `Bracket ${d.bracket}` : ''}${d.fresh ? ' · <span class="new14">new</span>' : ''}${d.ub ? ' · <span class="ub14" title="Universes Beyond: a crossover">UB</span>' : ''}${bw ? ` · ${bw}` : ''}${pl ? ` · ${pl.games} game${pl.games === 1 ? '' : 's'} here, ${pl.wins} won` : ''}${d.by ? ` · by <span class="by14">${esc(d.by)}</span>` : ''}</small>
    <span class="tile14-acts"><button class="btn tiny" data-tl="play">Play</button><button class="btn tiny" data-tl="tune">Tune</button>${d.saved ? '' : '<button class="btn tiny ghost" data-tl="keep">Keep</button>'}</span></div>`; };
  const now = Date.now();
  const precons = explore.filter(d => d.shelf === 'precon').sort((a, b) => String(b.released).localeCompare(String(a.released))).map(d => ({ ...d, fresh: !!d.released && (now - new Date(d.released).getTime()) / 864e5 <= 60 }))
    .filter(d => !(prefs.noUB14 && d.ub));
  const kept = savedDecks().map(x => ({ name: x.name, source: x.text, saved: true, by: builderInitials(x.from) }));
  const most = mostPlayed(hist).map(x => libraryDecks.find(d => d.name === x.deck) ? { name: x.deck, source: libraryDecks.find(d => d.name === x.deck).text, saved: true } : null).filter(Boolean);
  const shelves = [['precon', 'Official precons, newest first', precons], ['cedh', 'cEDH lists', explore.filter(d => d.shelf === 'cedh')], ['kept', 'Kept for later', kept], ['most', 'Most played here', most]];
  const all = Object.fromEntries(shelves.map(([k, , list]) => [k, list]));
  const q = $('librarySearch').value.trim();
  $('libraryStatus').textContent = `${explore.length} ready decks`;
  if (shelfAll14 && all[shelfAll14]) {
    const sh = shelves.find(x => x[0] === shelfAll14);
    const list = filterShelf(all[shelfAll14].map(d => ({ ...d, budgetWord: budgetWord(deckTotals14.get(d.name) ?? null) })), { q, bracket: +(/** @type {HTMLSelectElement | null} */ (document.getElementById('shelfBr14'))?.value || 0) || null, budget: /** @type {HTMLSelectElement | null} */ (document.getElementById('shelfBw14'))?.value || '' });
    $('libraryBody').innerHTML = `<p><button class="btn small ghost" data-tl="back">← All shelves</button> <b>${esc(sh[1])}</b> <span class="muted">${list.length}</span>
      <select class="input" id="shelfBr14" aria-label="Bracket"><option value="">Any bracket</option>${[2, 3, 4, 5].map(b => `<option>${b}</option>`).join('')}</select>
      <select class="input" id="shelfBw14" aria-label="Budget"><option value="">Any budget</option>${['Shoestring', 'Budget', 'Mid', 'Collector', 'Big spender'].map(b => `<option>${b}</option>`).join('')}</select></p><div class="shelf14 all">${list.map(tile).join('') || '<p class="muted">Nothing matches.</p>'}</div>`;
  } else {
    $('libraryBody').innerHTML = shelves.filter(([, , list]) => list.length).map(([k, title, list]) => { const l = q ? filterShelf(list, { q }) : list; return `<section class="shelfsec14"><h3>${esc(title)} <span class="muted">${l.length}</span> <button class="btn tiny ghost" data-tl="all" data-k="${k}">See all</button> <button class="btn tiny ghost" data-tl="surprise" data-k="${k}" title="One of these at random, in seat 1">Surprise me</button></h3><div class="shelf14">${l.slice(0, 12).map(tile).join('')}</div></section>`; }).join('') || emptyState('No decks here yet', 'Explore fills from the built-in lists and official precons (online once, then kept).');
  }
  const find = name => Object.values(all).flat().find(d => d.name === name);
  $('libraryBody').onclick = async e => {
    const b = /** @type {HTMLElement} */ (e.target).closest('[data-tl]');
    if (!b) return;
    const act = b.dataset.tl;
    if (act === 'back') { shelfAll14 = ''; renderShelves14(explore); return; }
    if (act === 'all') { shelfAll14 = b.dataset.k || ''; renderShelves14(explore); return; }
    if (act === 'surprise') { const d = surprise(all[b.dataset.k || ''] || []); if (d) { Object.assign(seats[0], { source: d.source, deck: null }); persist(); renderSeats(); $('libraryStatus').textContent = `Surprise: ${d.name} is in seat 1.`; } return; }
    const d = find(/** @type {HTMLElement} */ (b.closest('[data-n]'))?.dataset.n || '');
    if (!d) return;
    if (act === 'play') { Object.assign(seats[0], { source: d.source, deck: null }); persist(); renderSeats(); $('libraryStatus').textContent = `${d.name} is in seat 1.`; }
    else if (act === 'keep') { const text = d.source.startsWith('precon:') ? await preconText(d.source.slice(7)).catch(() => d.source) : d.source; keepSaved(d.name, text, 'Explore'); renderLibrary(); }
    else if (act === 'tune') { try { const deck = await loadDeck(d.source, () => {}, { format: 'commander' }); deck.deckName = d.name; wizard(deck); } catch (err) { $('libraryStatus').textContent = `Couldn't open it: ${err.message}`; } }
  };
  document.getElementById('shelfBr14')?.addEventListener('change', () => renderShelves14(explore));
  document.getElementById('shelfBw14')?.addEventListener('change', () => renderShelves14(explore));
}
// (item 2290) several lists at once: split on "Name: …" lines or "---", each read ("reading this as …") and saved
const splitLists = text => { const parts = []; let cur = { name: '', lines: [] }; for (const l of String(text).split(/\r?\n/)) { const m = l.match(/^\s*name\s*:\s*(.+)$/i); if (m || /^\s*-{3,}\s*$/.test(l)) { if (cur.lines.some(x => x.trim())) parts.push(cur); cur = { name: m ? m[1].trim().slice(0, 60) : '', lines: [] }; continue; } cur.lines.push(l); } if (cur.lines.some(x => x.trim())) parts.push(cur); return parts.map((p, i) => ({ name: p.name || `Imported deck ${i + 1}`, text: p.lines.join('\n').trim() })); };
$('btnBulkImport').addEventListener('click', () => { $('libBulk').hidden = !$('libBulk').hidden; });
$('libBulkText').addEventListener('input', () => {
  const parts = splitLists(/** @type {HTMLTextAreaElement} */ ($('libBulkText')).value);
  $('libBulkRead').innerHTML = parts.map(p => `<div><b>${esc(p.name)}</b>: ${readingAs(p.text)}</div>`).join('') || '';
});
$('btnBulkSave').addEventListener('click', async () => {
  const parts = splitLists(/** @type {HTMLTextAreaElement} */ ($('libBulkText')).value);
  let n = 0;
  for (const p of parts) { try { await saveDeck(p.name, p.text); n++; } catch (err) { $('libraryStatus').textContent = `Couldn't save ${p.name}: ${err.message}`; } }
  $('libraryStatus').textContent = `Saved ${n} of ${parts.length} list${parts.length === 1 ? '' : 's'}.`;
  if (n) { /** @type {HTMLTextAreaElement} */ ($('libBulkText')).value = ''; $('libBulkRead').innerHTML = ''; $('libBulk').hidden = true; renderLibrary(); }
});
// (colors in any order: "gw" finds a WG deck)
const sameColors = (w, colors) => /^[wubrgc]{1,5}$/.test(w) && !!colors && [...w].sort().join('') === [...colors.toLowerCase()].sort().join('');
// The Info panel under a library row: folder, tags, bracket, notes, and colors and bracket worked out from the cards
// (item 2222) the Maybeboard section of a saved list: names set aside, which games skip
const maybeOf = text => { const out = []; let on = false; for (const l of String(text).split(/\r?\n/)) { const t = l.trim(); if (/^(maybeboard|maybe)\b/i.test(t)) { on = true; continue; } if (on && /^(deck|commander|sideboard|companion|main|about)\b/i.test(t)) on = false; else if (on && t) out.push(t.replace(/^\d+x?\s+/, '')); } return out; };
function libPanel(tr, html) {
  tr.parentElement.querySelectorAll('.libpanel').forEach(x => x.remove());
  tr.insertAdjacentHTML('afterend', `<tr class="libpanel"><td colspan="9">${html}</td></tr>`);
  return tr.nextElementSibling;
}
function libInfo(tr, d) {
  const m = d.meta;
  const p = libPanel(tr, `<div class="libinfo-form">
    <label>Folder <input class="input" data-m="folder" value="${esc(m.folder)}" list="libFolders" maxlength="40"></label>
    <label>Tags <input class="input" data-m="tags" value="${esc(m.tags.join(', '))}" placeholder="tokens, budget" maxlength="120"></label>
    <label>Colors <input class="input" data-m="colors" value="${esc(m.colors)}" placeholder="WUBRG" maxlength="5"></label>
    <label>Bracket <select class="input" data-m="bracket"><option value="">–</option>${[1, 2, 3, 4, 5].map(b => `<option ${m.bracket === b ? 'selected' : ''}>${b}</option>`).join('')}</select></label>
    <label class="wide">Notes <input class="input" data-m="notes" value="${esc(m.notes)}" maxlength="300"></label>
    <div><button class="btn small" data-li="auto">Work out colors and bracket</button> <button class="btn small primary" data-li="save">Save</button> <span class="muted" data-li="msg"></span></div>
    <datalist id="libFolders">${[...new Set(libraryDecks.map(x => x.meta.folder).filter(Boolean))].map(f => `<option value="${esc(f)}">`).join('')}</datalist></div>`);
  const val = k => /** @type {HTMLInputElement} */ (p.querySelector(`[data-m="${k}"]`)).value;
  const say = t => { p.querySelector('[data-li="msg"]').textContent = t; };
  p.querySelector('[data-li="auto"]').addEventListener('click', async () => {
    try {
      say('Loading the deck…');
      const deck = await loadDeck(d.text, t => say(t), { format: d.cmdrs.length ? 'commander' : formatKey });
      const ids = new Set([...deck.commanders, ...deck.cards.map(c => c.card)].flatMap(c => c.colorIdentity || []));
      /** @type {HTMLInputElement} */ (p.querySelector('[data-m="colors"]')).value = 'WUBRG'.split('').filter(c => ids.has(c)).join('');
      if (deck.commanders.length) /** @type {HTMLSelectElement} */ (p.querySelector('[data-m="bracket"]')).value = String(estimateBracket(deck).bracket);
      say('Filled in: check and Save.');
    } catch (err) { say(`Couldn't load it: ${err.message}`); }
  });
  p.querySelector('[data-li="save"]').addEventListener('click', async () => {
    const meta = { folder: val('folder').trim(), tags: val('tags').split(',').map(t => t.trim()).filter(Boolean), colors: val('colors').toUpperCase().replace(/[^WUBRGC]/g, ''), bracket: +val('bracket') || null, notes: val('notes').trim() };
    try { await saveDeck(d.name, withMeta(d.text, meta), { previous: d.text }); renderLibrary(); } catch (err) { say(`Couldn't save: ${err.message}`); }
  });
}
function libHistory(tr, d) {
  const vs = versions(d.name);
  const summary = text => { const ch = diffLists(text, d.text); const add = ch.reduce((a, x) => a + Math.max(0, x.to - x.from), 0), cut = ch.reduce((a, x) => a + Math.max(0, x.from - x.to), 0); return `+${add} −${cut}`; };
  const p = libPanel(tr, vs.length ? `<p class="muted">Earlier versions of this deck saved on this PC (newest first), compared with the current list.</p>${vs.map((v, i) => `<div class="libver"><span>${esc(whenText(v.at))}</span> <span class="muted">${summary(v.text)} since then</span>
      <button class="btn small" data-v="${i}" data-vact="diff">Show changes</button><button class="btn small ghost" data-v="${i}" data-vact="restore">Restore</button><div class="libdiff" hidden></div></div>`).join('')}`
    : '<p class="muted">No earlier versions yet: each save from now on keeps the list it replaces (the last 10, on this PC).</p>');
  p.addEventListener('click', async e => {
    const b = e.target.closest('[data-vact]');
    if (!b) return;
    const v = vs[+b.dataset.v];
    if (b.dataset.vact === 'diff') {
      const box = b.parentElement.querySelector('.libdiff');
      const ch = diffLists(v.text, d.text);
      box.innerHTML = ch.length ? ch.map(x => `<div class="${x.to > x.from ? 'add' : 'cut'}">${x.to > x.from ? '+' : '−'}${Math.abs(x.to - x.from)} ${esc(x.name)}</div>`).join('') : '<span class="muted">Same cards (only the name or info changed).</span>';
      box.hidden = !box.hidden;
    } else if (await askUser(`Restore the version from ${whenText(v.at)}? The current list is kept as a version.`, { title: 'Restore a version', confirm: 'Restore' })) {
      try { await saveDeck(d.name, v.text, { previous: d.text }); renderLibrary(); } catch (err) { $('libraryStatus').textContent = err.message; }
    }
  });
}
// Matchup grid: the decks shown play each other head to head at full speed; each cell is the row deck's win rate
let gridStop = false;
$('btnGrid').addEventListener('click', async () => {
  if ($('btnGrid').dataset.running) { gridStop = true; return; }
  const q = $('librarySearch').value.trim().toLowerCase();
  const chosen = libraryDecks.filter(d => !q || `${d.name} ${d.text}`.toLowerCase().includes(q)).slice(0, 8);
  if (chosen.length < 2) { $('libraryStatus').textContent = 'The grid needs at least two decks (filter the list to choose which).'; return; }
  const per = +$('gridGames').value;
  gridStop = false;
  $('btnGrid').dataset.running = '1';
  $('btnGrid').textContent = 'Stop';
  try {
    const decks = [];
    for (const d of chosen) { $('libraryStatus').textContent = `Loading ${d.name}…`; decks.push(await loadDeck(d.text, () => {}, { format: formatKey })); }
    const n = decks.length;
    const wins = Array.from({ length: n }, () => Array(n).fill(0)), games = Array.from({ length: n }, () => Array(n).fill(0));
    const total = (n * (n - 1)) / 2 * per;
    let done = 0;
    const draw = () => {
      $('libraryBody').innerHTML = `<table class="grid"><thead><tr><th>Row deck wins vs…</th>${chosen.map((d, j) => `<th title="${esc(d.name)}">${j + 1}</th>`).join('')}<th class="num">Overall</th></tr></thead><tbody>
        ${chosen.map((d, i) => {
          const w = wins[i].reduce((a, b) => a + b, 0), g = games[i].reduce((a, b) => a + b, 0);
          return `<tr><td>${i + 1}. ${esc(d.name)}</td>${chosen.map((_, j) => (i === j ? '<td class="num muted">–</td>' : games[i][j]
            ? `<td class="num" title="${esc(d.name)} won ${wins[i][j]} of ${games[i][j]} against ${esc(chosen[j].name)}" style="background:color-mix(in srgb, ${wins[i][j] / games[i][j] >= 0.5 ? 'var(--good)' : 'var(--bad)'} ${Math.round(Math.abs(wins[i][j] / games[i][j] - 0.5) * 80)}%, transparent)">${Math.round((wins[i][j] / games[i][j]) * 100)}%</td>` : '<td></td>')).join('')}
            <td class="num"><b>${g ? Math.round((w / g) * 100) : 0}%</b></td></tr>`;
        }).join('')}</tbody></table>
        <p class="grid-legend muted" aria-hidden="true"><span>0%</span><i></i><span>50%</span><i class="hi"></i><span>100%</span> <span>of games won by the row deck (point at a cell for the count)</span></p>
        <p class="muted">${done} of ${total} games. Head-to-head ${esc(fmt().name)} games (two players, ${fmt().life} life each), AI pilots in their Auto style. Small samples are noisy.</p>`;
    };
    // (on every CPU core when the browser allows it, item 170; one game per pairing and seed, the same results either way)
    const jobs = [];
    const seed0 = Math.floor(Math.random() * 2 ** 31);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = 0; k < per; k++) {
      const [a, b] = k % 2 ? [j, i] : [i, j];
      jobs.push({ seed: (seed0 + jobs.length * 7919) >>> 0, format: formatKey, decks: [decks[a], decks[b]], styles: [a, b].map(x => learnedStyle(learnAs(decks[x])) || guessStyle(decks[x])), names: [`${a + 1}`, `${b + 1}`], i, j, a, b });
    }
    let onCores = false;
    try {
      onCores = await runOnCores(jobs, (r, job) => {
        if (r.over) recordGame(gameFromSummary(r, job.decks));
        games[job.i][job.j]++; games[job.j][job.i]++;
        if (r.winner != null) { const w = r.winner === 0 ? job.a : job.b, l = w === job.a ? job.b : job.a; wins[w][l]++; }
        done++;
        $('libraryStatus').textContent = `Playing… ${done} / ${total}`;
        if (done % 4 === 0) draw();
      }, { stop: () => gridStop });
    } catch (e) { console.warn('grid workers failed, playing here instead', e); }
    if (!onCores) for (let i = 0; i < n && !gridStop; i++) for (let j = i + 1; j < n && !gridStop; j++) {
      for (let k = 0; k < per && !gridStop; k++) {
        // Alternate who sits first
        const [a, b] = k % 2 ? [j, i] : [i, j];
        const g = new Game([a, b].map((x, s) => ({ playerName: `${x + 1}`, deckName: decks[x].deckName, color: SEAT_COLORS[s], agent: new Agent(learnedStyle(learnAs(decks[x])) || guessStyle(decks[x])), commanders: decks[x].commanders, learnAs: learnAs(decks[x]), cards: decks[x].cards })), { beat: async () => {} }, { format: formatKey, spellbook: tableSpellbook([decks[a], decks[b]]) });
        await g.run();
        if (g.over) recordGame(g);
        games[i][j]++; games[j][i]++;
        if (g.winner) { const w = g.winner.idx === 0 ? a : b, l = w === a ? b : a; wins[w][l]++; }
        done++;
        $('libraryStatus').textContent = `Playing… ${done} / ${total}`;
        if (done % 2 === 0) { draw(); await sleep(0); }
      }
    }
    draw();
    $('libraryStatus').textContent = gridStop ? `Stopped after ${done} games` : `Done: ${done} games`;
  } catch (err) {
    $('libraryStatus').textContent = `The grid stopped: ${err.message}`;
  }
  delete $('btnGrid').dataset.running;
  $('btnGrid').textContent = 'Matchup grid';
});
$('btnLibrary').addEventListener('click', () => { $('libraryModal').hidden = false; renderLibrary(); });
$('btnLibraryClose').addEventListener('click', () => { $('libraryModal').hidden = true; });
$('librarySearch').addEventListener('input', renderLibrary);
$('libFolder').addEventListener('change', renderLibrary);
// Import an Archidekt folder (item 156): pick decks from a public folder; each is saved to the library in a folder
// of the same name
$('btnArchFolder').addEventListener('click', async () => {
  const link = await askUser('Paste a public Archidekt folder link.', { title: 'Import an Archidekt folder', input: true, placeholder: 'https://archidekt.com/folders/12345', confirm: 'Open' });
  const id = link?.match(/archidekt\.com\/folders\/(\d+)/i)?.[1] || link?.match(/^\s*(\d+)\s*$/)?.[1];
  if (!link) return;
  if (!id) { $('libraryStatus').textContent = 'That isn\'t an Archidekt folder link.'; return; }
  $('libraryStatus').textContent = 'Reading the folder…';
  try { showArchFolder(await archidektFolder(id)); } catch (err) { $('libraryStatus').textContent = `Couldn't read the folder: ${err.message}`; }
});
function showArchFolder(f) {
  $('libraryStatus').textContent = '';
  $('libraryBody').innerHTML = `<h3>${esc(f.name)}${f.owner ? ` <span class="muted">by ${esc(f.owner)}</span>` : ''}</h3>
    ${f.decks.length ? `<p><label><input type="checkbox" id="archAll" checked> All</label></p>${f.decks.map(d => `<div><label><input type="checkbox" class="archpick" value="${d.id}" checked> ${esc(d.name)} <span class="muted">${d.size} cards</span></label></div>`).join('')}
      <p><button class="btn primary" id="btnArchSave">Save the chosen decks to the library</button> <span class="muted">They go in a folder named "${esc(f.name)}".</span></p>` : '<p class="muted">No public decks in this folder.</p>'}
    ${f.subfolders.length ? `<p class="muted">Subfolders: ${f.subfolders.map(s => `<button class="btn small" data-archsub="${s.id}">${esc(s.name)}</button>`).join(' ')}</p>` : ''}
    <p><button class="btn ghost small" id="btnArchBack">Back to the library</button></p>`;
  $('archAll')?.addEventListener('change', e => document.querySelectorAll('.archpick').forEach(x => { /** @type {HTMLInputElement} */ (x).checked = /** @type {HTMLInputElement} */ (e.target).checked; }));
  $('btnArchBack').addEventListener('click', renderLibrary);
  $('libraryBody').querySelectorAll('[data-archsub]').forEach(b => b.addEventListener('click', async () => { try { showArchFolder(await archidektFolder(/** @type {HTMLElement} */ (b).dataset.archsub)); } catch (err) { $('libraryStatus').textContent = err.message; } }));
  $('btnArchSave')?.addEventListener('click', async () => {
    const ids = [...document.querySelectorAll('.archpick:checked')].map(x => /** @type {HTMLInputElement} */ (x).value);
    let n = 0;
    for (const id of ids) {
      try {
        $('libraryStatus').textContent = `Saving ${n + 1} of ${ids.length}…`;
        const d = await archidektDeckText(id);
        await saveDeck(d.name, withMeta(d.text, { folder: f.name, tags: ['archidekt'], colors: '', bracket: null, notes: `From https://archidekt.com/decks/${id}` }));
        n++;
      } catch (err) { $('libraryStatus').textContent = `Couldn't save deck ${id}: ${err.message}`; }
    }
    await renderLibrary();
    $('libraryStatus').textContent = `Saved ${n} of ${ids.length} decks in the folder "${f.name}".`;
  });
}
$('libraryBody').addEventListener('click', async e => {
  const tune = e.target.closest('.libtune');
  if (tune) {
    const d = libraryDecks.find(x => x.name === tune.dataset.name);
    if (!d) return;
    tune.disabled = true;
    try { const deck = await loadDeck(d.text, () => {}, { format: 'commander' }); deck.deckName = d.name; deck.maybe = maybeOf(d.text); wizard(deck); } catch (err) { $('libraryStatus').textContent = `Couldn't open it: ${err.message}`; }
    tune.disabled = false;
    return;
  }
  const seat = e.target.closest('.libseat'), del = e.target.closest('.libdel');
  const twin = e.target.closest('.libcopy, .libfile'), src = twin && libraryDecks.find(x => x.name === twin.dataset.name);
  if (src) {
    if (twin.classList.contains('libfile')) { download(`${src.name.replace(/[^\w .-]+/g, '-').trim() || 'deck'}.txt`, src.text, 'text/plain'); return; }
    try { const n = await saveDeck(copyName(src.name, libraryDecks.map(x => x.name)), src.text, { previous: null }); await renderLibrary(); $('libraryStatus').textContent = `Copied as "${n}".`; } catch (err) { $('libraryStatus').textContent = `Couldn't copy it: ${err.message}`; }
    return;
  }
  const info = e.target.closest('.libinfo, .libhist');
  if (info) {
    const d = libraryDecks.find(x => x.name === info.dataset.name), tr = info.closest('tr');
    if (d) (info.classList.contains('libinfo') ? libInfo : libHistory)(tr, d);
    return;
  }
  if (seat) {
    const d = libraryDecks.find(x => x.name === seat.dataset.name);
    Object.assign(seats[+seat.dataset.seat], { source: d.text, deck: null });
    persist();
    renderSeats();
    $('libraryStatus').textContent = `${d.name} goes into seat ${+seat.dataset.seat + 1}. Close this and click "Load decks".`;
  } else if (del && await askUser(`Delete "${del.dataset.name}" from your library?`, { title: 'Delete a deck', confirm: 'Delete', danger: true })) {
    await deleteDeck(del.dataset.name).catch(err => { $('libraryStatus').textContent = err.message; });
    renderLibrary();
  }
});

const TYPE_KEY = { Lands: 'land', Creatures: 'creature', Planeswalkers: 'planeswalker', Instants: 'instant', Sorceries: 'sorcery', Artifacts: 'artifact', Enchantments: 'enchantment', Other: 'other' };
function showDeck(s) {
  const d = s.deck;
  if (!d) return;
  const all = [...d.commanders.map(c => ({ card: c, qty: 1 })), ...d.cards];
  const spells = all.filter(x => !x.card.fx.type.land);
  const curve = Array(8).fill(0);
  for (const { card, qty } of spells) curve[Math.min(7, Math.floor(card.cmc || 0))] += qty;
  const top = Math.max(1, ...curve);
  const pips = { W: 0, U: 0, B: 0, R: 0, G: 0 };
  for (const { card, qty } of spells) for (const [, c] of (card.manaCost || '').matchAll(/\{([WUBRG])(?:\/[WUBRGP])?\}/g)) pips[c] += qty;
  const types = {};
  for (const { card, qty } of all) {
    const t = card.fx.type;
    const k = t.land ? 'Lands' : t.creature ? 'Creatures' : t.planeswalker ? 'Planeswalkers' : t.instant ? 'Instants' : t.sorcery ? 'Sorceries' : t.artifact ? 'Artifacts' : t.enchantment ? 'Enchantments' : 'Other';
    types[k] = (types[k] || 0) + qty;
  }
  const cov = coverage(d);
  const avg = spells.reduce((a, x) => a + (x.card.cmc || 0) * x.qty, 0) / Math.max(1, spells.reduce((a, x) => a + x.qty, 0));
  const combos = combosIn(all.map(x => x.card), d.spellbook);
  // Suggestions from the latest batch run, if this deck was in it
  const st = lastCardStats.get(d.deckName);
  let tips = '';
  if (st) {
    const min = Math.max(3, Math.round(st.played * 0.1));
    const rows = [...st.cards.entries()].filter(([, c]) => c.games >= min).map(([name, c]) => ({ name, games: c.games, lift: c.wins / c.games - st.base }));
    const cut = rows.filter(r => r.lift <= -0.1).sort((a, b) => a.lift - b.lift).slice(0, 6);
    const keep = rows.filter(r => r.lift >= 0.15).sort((a, b) => b.lift - a.lift).slice(0, 6);
    tips = `<h3>From your last batch run (${st.played} games)</h3>
      ${keep.length ? `<p><b>Key cards:</b> ${keep.map(r => `${esc(r.name)} (+${Math.round(r.lift * 100)})`).join(', ')}</p>` : ''}
      ${cut.length ? `<p><b>Worth a look to cut:</b> ${cut.map(r => `${esc(r.name)} (${Math.round(r.lift * 100)})`).join(', ')}</p>` : '<p class="muted">No card stands out as a clear underperformer.</p>'}
      <p class="muted">Numbers are win-rate points compared with the deck's average when the card was cast. Small samples are noisy.</p>`;
  }
  $('deckTitle').textContent = d.deckName;
  $('deckBody').innerHTML = `
    ${statTiles([
      { label: 'Cards', value: all.reduce((n, x) => n + x.qty, 0) },
      { label: 'Lands', value: types.Lands || 0 },
      { label: 'Avg mana value', value: avg.toFixed(2), title: 'Average mana value of the nonland cards' },
      { label: 'Combos', value: combos.length, tone: combos.length ? 'gold' : '', title: 'Known combos among these cards' },
      { label: 'Simulated', value: `${cov.pct}%`, tone: cov.pct >= 90 ? 'good' : cov.pct >= 75 ? '' : 'warn', title: 'How much of the deck the simulator understands' },
      ...(d.commanders.length ? [{ label: 'Bracket', value: estimateBracket(d).bracket, title: BRACKETS[estimateBracket(d).bracket].name }] : []),
    ])}
    <div class="deck-stats">
      <div><h3>Mana curve</h3>${curveChart(curve, { avg })}
        <p class="chart-note">Nonland cards by mana value.</p></div>
      <div><h3>Color pips</h3>${pipChart(pips, countSources(all))}</div>
      <div><h3>Card types</h3>${typeChart(Object.fromEntries(Object.entries(types).map(([k, n]) => [TYPE_KEY[k], n])))}</div>
    </div>
    ${d.commanders.length ? '<h3>Deck health</h3><div id="deckHealth"><p><button class="btn small" id="btnDeckHealth">Check lands, ramp, card draw, removal and wipes</button> <span class="muted">Uses Scryfall card tags; each card is asked about once.</span></p></div>' : ''}
    <p class="deck-exports"><span class="muted">Export:</span> <button class="btn small" data-exp="dek" title="An MTGO deck file (cards matched by name)">MTGO .dek</button><button class="btn small" data-exp="arena" title="Copy the list in MTG Arena's import format">Arena text</button><button class="btn small" data-exp="check" title="A checklist by card type with set and number, to print or tick off">Checklist</button><button class="btn small" data-exp="print" title="Print this page, or save it as a PDF from the print window">Print</button></p>
    <h3>Card art</h3><div id="artPick"><p class="muted">Choose a card to see its printings, then pick the art this deck uses.</p><select id="artCard" class="input"><option value="">—</option>${[...new Set(all.map(x => x.card.name))].sort().map(n => `<option>${esc(n)}</option>`).join('')}</select><div id="artPicks" class="art-picks"></div></div>
    <h3>Draw odds</h3><div id="drawOdds"><p><select id="oddsWhat" class="input"></select> <label class="muted">at least <select id="oddsK" class="sbracket"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></label></p><div id="oddsOut"></div></div>
    <h3>Goldfish</h3><div id="goldfish"><p><button class="btn small" id="btnSampleHand">Sample hand</button>
      <label class="muted">Solo runs <select id="gfRuns" class="sbracket"><option>100</option><option>250</option><option>1000</option></select></label> <button class="btn small" id="btnGoldfish">Run the AI pilot alone</button></p>
      <div id="gfHand"></div><div id="gfRunsOut"></div></div>
    <h3>What the simulator understands: ${cov.pct}%</h3>
    ${cov.ignored.length ? `<p class="muted">These cards are cast and put on the battlefield, but their special abilities do nothing in the simulator, so their real strength isn't reflected in results:</p><p class="ignored">${cov.ignored.map(esc).join(' · ')}</p>` : '<p class="muted">Every non-basic card is at least partly understood.</p>'}
    ${d.commanders.length ? (() => { const est = estimateBracket(d), diff = bracketDifferences(est, d.sbBracket); return `<h3>Bracket ${est.bracket}: ${BRACKETS[est.bracket].name}</h3>${bracketScale(BRACKETS, est.bracket, d.sbBracket?.about || null)}<p class="chart-note">${esc(BRACKETS[est.bracket].blurb)}</p><ul>${est.reasons.map(r => `<li>${esc(r)}</li>`).join('') || '<li>No Game Changers, two-card combos, extra turns or mass land destruction.</li>'}</ul>${d.sbBracket ? `<p>Commander Spellbook: <b>${esc(d.sbBracket.name)}</b>${d.sbBracket.about ? ` (about bracket ${d.sbBracket.about})` : ''}.${diff.length ? '' : ' The two agree.'}</p>${diff.length ? `<ul class="muted">${diff.slice(1).map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}` : ''}`; })() : ''}
    ${d.commanders.length ? '<h3>Combos one card away</h3><div id="almostCombos"><p><button class="btn small" id="btnAlmost">Ask Commander Spellbook</button> <span class="muted">Combos in your colors that need just one more card.</span></p></div>' : ''}
    ${combos.length ? `<h3>Combos (${combos.length})</h3><ul>${combos.map(c => { const s = comboPlay(c); return `<li>${esc(c.label)}: ${esc(c.note)} <span class="${s.status === 'supported' ? 'muted' : 'warn'}">· ${s.status === 'supported' ? 'played out with the real cards' : `${esc(s.status)}: ${esc(s.reason)}`}</span></li>`; }).join('')}</ul>` : ''}
    ${(d.spellbookCatalog || []).length ? `<h3>Commander Spellbook's combos (${d.spellbookCatalog.length})</h3><p class="muted">What Commander Spellbook lists for this deck, and whether the game can play each one out with the real cards. The AI only goes for those; the others' cards still work as usual when they're played.</p><ul>${['supported', 'partial', 'unsupported', 'invalid'].flatMap(st => d.spellbookCatalog.filter((/** @type {any} */ e) => e.status === st)).map((/** @type {any} */ e) => `<li><b>${esc(e.status)}</b> · ${esc((e.pieces.length ? e.pieces : ['?']).join(' + '))}${e.result ? ` (${esc(e.result)})` : ''}: ${esc(e.reason)}</li>`).join('')}</ul>` : ''}
    ${tips || '<p class="muted">Run a batch with this deck seated to get card suggestions.</p>'}
    ${hasCollection() ? (() => { const miss = missingCards(d); return `<h3>Collection</h3>${miss.length ? `<p>Missing ${miss.reduce((a, m) => a + m.need - m.have, 0)} cards (${miss.length} different): <button class="btn small" id="btnCopyMissing">Copy the list</button></p><p class="ignored">${miss.map(m => `${m.need - m.have} ${esc(m.name)}`).join(' · ')}</p>` : '<p>✔ You own every card in this deck.</p>'}`; })() : ''}
    ${masteryHtml(d)}
    ${learnedHtml(d)}
    <h3>Compared with tournament lists</h3>
    <div id="metaCompare"><p><button class="btn small" id="btnCompareMeta">Compare with recent EDHTop16 lists for this commander</button></p></div>`;
  $('btnCompareMeta')?.addEventListener('click', async () => {
    const box = $('metaCompare');
    box.innerHTML = '<p class="muted">Loading…</p>';
    try {
      const r = await compareWithMeta(d, t => { box.innerHTML = `<p class="muted">${esc(t)}</p>`; });
      box.innerHTML = `<p class="muted">${r.lists} recent top-16 lists for ${esc(r.commander)}.</p>
        ${r.missing.length ? `<p><b>Most of them play, and you don't:</b> ${r.missing.slice(0, 25).map(m => `${esc(m.name)} (${Math.round(m.share * 100)}%)`).join(', ')}</p>` : '<p>You play everything that at least half of them play.</p>'}
        ${r.unique.length ? `<p><b>Yours alone</b> (none of them play): ${r.unique.slice(0, 30).map(esc).join(', ')}</p>` : '<p>Every card you play shows up in at least one of their lists.</p>'}`;
    } catch (err) { box.innerHTML = `<p class="muted">Couldn't compare: ${esc(err.message)}</p>`; }
  });
  $('btnCopyMissing')?.addEventListener('click', e => { navigator.clipboard?.writeText(missingCards(d).map(m => `${m.need - m.have} ${m.name}`).join('\n')).then(() => { /** @type {HTMLElement} */ (e.target).textContent = 'Copied'; }).catch(() => {}); });
  // More exports (item 153)
  $('deckBody').querySelector('.deck-exports')?.addEventListener('click', async e => {
    const b = e.target.closest('[data-exp]');
    if (!b) return;
    const file = (d.deckName || 'deck').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'deck';
    if (b.dataset.exp === 'print') { window.print(); return; }
    if (b.dataset.exp === 'dek') download(`${file}.dek`, dekXml(d), 'application/xml');
    else if (b.dataset.exp === 'check') download(`${file}-checklist.txt`, checklistText(d), 'text/plain');
    else { try { await navigator.clipboard.writeText(arenaText(d)); b.textContent = 'Copied'; } catch { download(`${file}-arena.txt`, arenaText(d), 'text/plain'); } }
  });
  // Draw odds (item 150): by turn N you have seen 7 + N cards (one fewer on the play in a duel, where the first
  // player skips the first draw). Categories: lands, each card type, the deck health roles once checked, combo pieces.
  const lib = d.cards.reduce((a, x) => a + x.qty, 0);
  const oddsSets = () => {
    const sets = [{ id: 'lands', label: 'Lands', n: d.cards.filter(x => x.card.fx.type.land).reduce((a, x) => a + x.qty, 0) }];
    for (const t of ['creature', 'instant', 'sorcery', 'artifact', 'enchantment', 'planeswalker']) {
      const n = d.cards.filter(x => !x.card.fx.type.land && x.card.fx.type[t]).reduce((a, x) => a + x.qty, 0);
      if (n) sets.push({ id: t, label: t === 'sorcery' ? 'Sorceries' : `${t[0].toUpperCase() + t.slice(1)}s`, n });
    }
    // (the deck health roles, once Check has been run for this deck: they are kept per card)
    const tags = store('ct.otags2') || {};
    for (const [k, label] of [['ramp', 'Ramp'], ['draw', 'Card draw'], ['removal', 'Targeted removal'], ['wipe', 'Board wipes']]) {
      const n = d.cards.filter(x => tags[x.card.name]?.tags.includes(k)).reduce((a, x) => a + x.qty, 0);
      if (n) sets.push({ id: k, label: `${label} (from Deck health)`, n });
    }
    combos.forEach((c, i) => {
      const n = d.cards.filter(x => c.pieces.some(p => p.toLowerCase() === x.card.name.toLowerCase())).reduce((a, x) => a + x.qty, 0);
      if (n) sets.push({ id: `combo${i}`, label: `A piece of ${c.label}`, n });
    });
    return sets;
  };
  const sets = oddsSets();
  if ($('oddsWhat')) {
    $('oddsWhat').innerHTML = `<optgroup label="Groups">${sets.map((s, i) => `<option value="s${i}">${esc(s.label)} (${s.n})</option>`).join('')}</optgroup>
      <optgroup label="One card">${[...d.cards].filter(x => !x.card.fx.type.land || !/\bbasic\b/i.test(x.card.typeLine || '')).sort((a, b) => a.card.name.localeCompare(b.card.name)).map(x => `<option value="c${esc(x.card.name)}">${esc(x.card.name)}${x.qty > 1 ? ` (${x.qty})` : ''}</option>`).join('')}</optgroup>`;
    const drawOdds = () => {
      const v = $('oddsWhat').value, k = +$('oddsK').value;
      const K = v.startsWith('s') ? sets[+v.slice(1)].n : d.cards.find(x => x.card.name === v.slice(1))?.qty || 0;
      const turns = [1, 2, 3, 4, 5, 6, 8, 10];
      const pc = p => `${Math.round(p * 100)}%`;
      const every = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      $('oddsOut').innerHTML = `${lineChart([{ name: 'On the draw', points: every.map(t => atLeast(lib, K, 7 + t, k)) }, { name: 'On the play (duel)', points: every.map(t => atLeast(lib, K, 6 + t, k)) }], { xs: every, label: `Chance of at least ${k} by each turn` })}<table class="odds"><thead><tr><th>By turn</th>${turns.map(t => `<th class="num">${t}</th>`).join('')}</tr></thead><tbody>
        <tr><td>On the draw</td>${turns.map(t => `<td class="num">${pc(atLeast(lib, K, 7 + t, k))}</td>`).join('')}</tr>
        <tr><td class="muted">On the play (duel)</td>${turns.map(t => `<td class="num muted">${pc(atLeast(lib, K, 6 + t, k))}</td>`).join('')}</tr>
        <tr><td class="muted">Opening hand</td><td class="num muted" colspan="${turns.length}" style="text-align:left">${pc(atLeast(lib, K, 7, k))} in the first 7 cards</td></tr></tbody></table>
        <p class="muted">The chance of at least ${k} of these ${K} cards among the cards seen from the ${lib}-card library, without mulligans or extra draws.</p>`;
    };
    $('oddsWhat').addEventListener('change', drawOdds);
    $('oddsK').addEventListener('change', drawOdds);
    drawOdds();
  }
  // Goldfish (item 149): sample hands, and the AI pilot playing the deck alone
  let sampler = null;
  const drawHand = () => {
    const card = c => `<img decoding="async" class="gf-card" src="${esc(c.imgSmall || c.imgNormal || '')}" alt="${esc(c.name)}" title="${esc(c.name)}" loading="lazy">`;
    const lands = sampler.hand.filter(c => c.fx?.type.land).length;
    $('gfHand').innerHTML = `<div class="gf-row">${sampler.hand.map(card).join('')}</div>
      <p class="muted">${sampler.mulligans ? `Mulligan ${sampler.mulligans}: put ${sampler.mulligans} card${sampler.mulligans === 1 ? '' : 's'} on the bottom. ` : ''}${lands} land${lands === 1 ? '' : 's'} in the hand.</p>
      ${sampler.drawn.length ? `<p class="muted">Draws, turn by turn:</p><div class="gf-row">${sampler.drawn.map(card).join('')}</div>` : ''}
      <p><button class="btn small" data-gf="mull">Mulligan</button><button class="btn small" data-gf="draw">Draw</button><button class="btn small" data-gf="new">New hand</button></p>`;
  };
  $('btnSampleHand')?.addEventListener('click', () => { sampler = sampleHands(d); drawHand(); });
  $('gfHand')?.addEventListener('click', e => {
    const b = e.target.closest('[data-gf]');
    if (!b || !sampler) return;
    if (b.dataset.gf === 'mull') sampler.mulligan(); else if (b.dataset.gf === 'draw') sampler.draw(); else sampler.newHand();
    drawHand();
  });
  // (item 335) the share of the games in which each thing had happened by each turn, from the turns the runs report
  const gfChart = r => {
    const turns = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], by = list => turns.map(t => list.filter(v => v <= t).length / Math.max(1, r.runs));
    const series = [];
    if (d.commanders.length && r.cmd.length) series.push({ name: 'Commander cast', points: by(r.cmd) });
    if (r.combo.length) series.push({ name: 'A combo started', points: by(r.combo) });
    if (r.win.length) series.push({ name: 'Won alone', points: by(r.win) });
    return series.length ? lineChart(series, { xs: turns, label: `Share of ${r.runs} games by turn` }) : '';
  };
  let gfStop = false;
  $('btnGoldfish')?.addEventListener('click', async () => {
    const btn = $('btnGoldfish');
    if (btn.dataset.running) { gfStop = true; return; }
    gfStop = false;
    btn.dataset.running = '1';
    btn.textContent = 'Stop';
    const out = $('gfRunsOut');
    try {
      const r = await goldfishRuns(d, { runs: +$('gfRuns').value, format: d.format || formatKey, stop: () => gfStop || $('deckModal').hidden, onProgress: (k, n) => { out.innerHTML = `<p class="muted">Playing ${k} of ${n}…</p>`; } });
      const t = v => (v == null ? '–' : `turn ${v.toFixed(1)}`);
      const pct = (a, n) => `${Math.round((a / Math.max(1, n)) * 100)}%`;
      out.innerHTML = `<ul>
        ${d.commanders.length ? `<li>Commander cast: <b>${t(r.avgCmd)}</b> on average (${pct(r.cmd.length, r.runs)} of games by turn 10)</li>` : ''}
        <li>A combo started: <b>${r.combo.length ? t(r.avgCombo) : 'never'}</b>${r.combo.length ? ` (${pct(r.combo.length, r.runs)} of games)` : ''}</li>
        <li>Won alone (a 40-life opponent who only plays lands): <b>${r.win.length ? t(r.avgWin) : 'not by turn 10'}</b>${r.win.length ? ` (${pct(r.win.length, r.runs)} of games)` : ''}</li>
        <li>Lands on the battlefield after three turns: ${r.avgLandsT3 == null ? '–' : r.avgLandsT3.toFixed(2)} · mulligans per game: ${r.avgMulls.toFixed(2)}</li></ul>
        ${gfChart(r)}
        <p class="muted">${r.runs} games, one seed each (the same seeds every time, so changes to the deck compare fairly), the AI pilot going first, up to its tenth turn.</p>`;
    } catch (err) { out.innerHTML = `<p class="muted">Couldn't run: ${esc(err.message)}</p>`; }
    delete btn.dataset.running;
    btn.textContent = 'Run the AI pilot alone';
  });
  $('btnAlmost')?.addEventListener('click', async () => {
    const box = $('almostCombos');
    box.innerHTML = '<p class="muted">Asking Commander Spellbook…</p>';
    try {
      const list = await almostCombos(d.commanders.map(c => c.name), d.cards.map(c => c.card.name));
      box.innerHTML = list.length ? `<ul>${list.slice(0, 15).map(c => `<li>Add <b>${esc(c.missing[0])}</b> to ${c.have.map(esc).join(' + ')}: ${esc(c.produces.slice(0, 3).join(', ') || 'a combo')} <a href="https://commanderspellbook.com/combo/${encodeURIComponent(c.id)}/" target="_blank" rel="noopener" class="muted">details</a></li>`).join('')}</ul>
        <p class="muted">${list.length} combo${list.length === 1 ? '' : 's'} one card away, most popular first${list.length > 15 ? ' (the first 15 shown)' : ''}. The simulator plays combos that end in a win, infinite damage or infinite mana; others are listed for interest.</p>` : '<p>No combo in your colors is one card away.</p>';
    } catch (err) { box.innerHTML = `<p class="muted">Couldn't reach Commander Spellbook: ${esc(err.message)}</p>`; }
  });
  $('btnDeckHealth')?.addEventListener('click', async () => {
    const box = $('deckHealth');
    box.innerHTML = '<p class="muted">Checking…</p>';
    try {
      const h = await deckHealth(d, t => { box.innerHTML = `<p class="muted">${esc(t)}</p>`; });
      const row = (k, t) => { const n = h.counts[k], ok = n >= t.min && n <= t.max; return `<tr class="${ok ? 'ok' : 'warn'}"><td>${t.label}</td><td class="num"><b>${n}</b></td><td class="muted">${t.min}–${t.max}</td><td>${ok ? '✔' : n < t.min ? 'low' : 'high'}</td><td class="muted small">${(h.tagged[k] || []).map(esc).join(', ')}</td></tr>`; };
      box.innerHTML = `<table class="health"><tbody>${Object.entries(HEALTH_TEMPLATE).map(([k, t]) => row(k, t)).join('')}</tbody></table>
        ${h.notes.length ? `<ul>${h.notes.map(n => `<li>${esc(n.text)}${HEALTH_TEMPLATE[n.k]?.tag && h.counts[n.k] < HEALTH_TEMPLATE[n.k].min ? ` <span class="health-sugg" data-k="${n.k}"></span>` : ''}</li>`).join('')}</ul>` : '<p>✔ Everything is inside the usual ranges.</p>'}
        <p class="muted">Ranges are a common rule of thumb for 100-card Commander decks, not rules: fast combo decks run less of everything. Card roles come from Scryfall's community tags and can miss a card.</p>`;
      for (const el of box.querySelectorAll('.health-sugg')) {
        const list = await healthSuggestions(d, el.dataset.k);
        if (list.length) el.innerHTML = `Popular in your colors: ${list.map(esc).join(', ')}.`;
      }
    } catch (err) { box.innerHTML = `<p class="muted">Couldn't check: ${esc(err.message)}</p>`; }
  });
  $('btnForgetDeck')?.addEventListener('click', () => { forgetDeck(learnAs(d)); showDeck(s); });
  // (Round 12, item 2158) art choice: a card's printings (the printings file offline, else Scryfall); the one picked is
  // written into the list as "1 Name (SET) number", so the deck keeps it wherever it goes
  $('artCard')?.addEventListener('change', async e => {
    const name = /** @type {HTMLSelectElement} */ (e.target).value;
    const box = $('artPicks');
    if (!name) { box.innerHTML = ''; return; }
    box.innerHTML = '<p class="muted">Looking up printings…</p>';
    try {
      const r = await sf('/cards/search?unique=prints&order=released&q=' + encodeURIComponent(`!"${name.split(' // ')[0]}" game:paper`));
      const list = (r.data || []).filter(c => c.image_uris?.small || c.card_faces?.[0]?.image_uris?.small).slice(0, 36);
      const cur = all.find(x => x.card.name === name)?.card;
      box.innerHTML = list.length ? list.map(c => {
        const img = c.image_uris?.small || c.card_faces?.[0]?.image_uris?.small;
        const on = cur?.set === c.set && String(cur?.cn) === String(c.collector_number);
        return `<button type="button" class="art-pick${on ? ' on' : ''}" data-set="${esc(c.set)}" data-cn="${esc(c.collector_number)}" title="${esc(c.set_name || c.set)} #${esc(c.collector_number)}"><img src="${esc(imgUrl(img))}" alt="${esc(c.set_name || c.set)}" loading="lazy"><small>${esc(String(c.set).toUpperCase())}</small></button>`;
      }).join('') : '<p class="muted">No other printings found.</p>';
      box.querySelectorAll('.art-pick').forEach(b => b.addEventListener('click', () => {
        const el = /** @type {HTMLElement} */ (b);
        const set = String(el.dataset.set).toUpperCase(), cn = String(el.dataset.cn);
        // (the card's line, with or without a printing already: "1 Name" or "1 Name (SET) 123")
        const text = deckText(d).split('\n').map(l => {
          const m = l.match(/^(\d+) (.+?)(?: \([^)]*\) \S+)?$/);
          return m && m[2] === name ? `${m[1]} ${name} (${set}) ${cn}` : l;
        }).join('\n');
        Object.assign(s, { source: text, deck: null });
        persist(); renderSeats();
        $('deckModal').hidden = true;
        notice(`${name}: the ${set} art, from the next load of this seat.`);
      }));
    } catch (err) { box.innerHTML = `<p class="muted">Couldn't look it up: ${esc(err.message)}</p>`; }
  });
  $('deckModal').hidden = false;
}
function masteryHtml(d) {
  const m = mastery(learnAs(d));
  const pct = Math.round((m.into / m.span) * 100);
  return `<h3>Deck mastery: level ${m.level}</h3>
    <div class="mastery-bar" title="${m.xp} points"><span style="width:${m.next ? pct : 100}%"></span></div>
    <p class="muted">${m.games} games, ${m.wins} wins${m.games ? ` (${Math.round((m.wins / m.games) * 100)}%)` : ''} · ${m.next ? `${m.span - m.into} points to level ${m.level + 1} (10 a game, 15 more for a win)` : 'top level (20)'}</p>
    ${m.top.length ? `<p><b>Best cards</b> (cast most in its wins): ${m.top.map(c => `${esc(c.name)} <span class="muted">${c.wins}/${c.casts}</span>`).join(', ')}</p>` : ''}`;
}
function learnedHtml(d) {
  const L = learnedSummary(learnAs(d));
  if (!L) return '<h3>What its AI has learned</h3><p class="muted">Nothing yet. Every finished game (batch runs especially) teaches this deck\'s AI which of its cards show up in wins.</p>';
  const list = rows => rows.map(([n, b]) => `${esc(n)} (${b > 0 ? '+' : ''}${b.toFixed(1)})`).join(', ');
  return `<h3>What its AI has learned (${L.games} games, ${L.wins} wins)</h3>
    ${L.best.length || L.worst.length ? `${L.best.length ? `<p><b>Plays more eagerly:</b> ${list(L.best)}</p>` : ''}${L.worst.length ? `<p><b>Plays less eagerly:</b> ${list(L.worst)}</p>` : ''}`
      : `<p class="muted">${L.games < 5 ? 'It needs at least 5 games before it changes how it plays.' : 'No card stands out yet.'}</p>`}
    ${L.styles.length ? `<p><b>By play style:</b> ${L.styles.map(s => `${esc(STYLES[s.style] || s.style)} ${s.wins}/${s.games}`).join(', ')}${L.style ? `. <b>Auto now plays it ${esc(STYLES[L.style] || L.style)}.</b>` : '. Auto picks a style from the list until one clearly wins more (12+ games).'}</p>` : ''}
    <p><button class="btn small" id="btnForgetDeck">Forget what it learned</button></p>`;
}

// ---------- tournament: more than four decks, shuffled into pods every round
let tourneyStop = false;
$('btnTourney').addEventListener('click', () => { if (game && !clock.paused) togglePlay(); $('tourneyModal').hidden = false; });
$('btnTourneyClose').addEventListener('click', () => { tourneyStop = true; $('tourneyModal').hidden = true; });
$('btnTourneyStop').addEventListener('click', () => { tourneyStop = true; });
$('tourneyDecks').value = store('ct.tourney') || '';
$('tourneyDecks').addEventListener('input', e => store('ct.tourney', e.target.value));
$('btnTourneyRun').addEventListener('click', runTourney);

function tourneyEntries(text) {
  // Pasted lists are separated by "---"; otherwise every non-empty line is its own deck (link or "random")
  if (/^\s*---\s*$/m.test(text)) return text.split(/^\s*---\s*$/m).map(s => s.trim()).filter(Boolean);
  return text.split('\n').map(s => s.trim()).filter(Boolean);
}

async function runTourney() {
  const status = t => { $('tourneyStatus').textContent = t; };
  const entries = tourneyEntries($('tourneyDecks').value);
  // Pods are a table's worth of players: four in Commander, two in duel formats
  const P = fmt().seats;
  if (entries.length < P + 1) { status(`Enter at least ${P + 1} decks (${P} fit in a normal game).`); return; }
  const rounds = +$('tourneyRounds').value, perPod = +$('tourneyGames').value;
  $('btnTourneyRun').disabled = true;
  $('btnTourneyStop').hidden = false;
  $('tourneyBar').style.width = '0';
  tourneyStop = false;
  try {
    const decks = [];
    for (const [i, src] of entries.entries()) {
      status(`Loading deck ${i + 1} of ${entries.length}…`);
      const d = await loadDeck(src, msg => status(`Deck ${i + 1}: ${msg}`), { format: formatKey });
      try { await fetchSpellbook(d); } catch { /* the built-in combo list still applies */ }
      decks.push({ deck: d, games: 0, wins: 0, points: 0, place: 0, byes: 0 });
    }
    const podsPerRound = Math.floor(decks.length / P);
    const total = rounds * podsPerRound * perPod;
    let played = 0;
    const fast = { beat: async () => { if (tourneyStop) throw new Abort(); } };
    for (let r = 0; r < rounds && !tourneyStop; r++) {
      // Byes go to the decks that have sat out least so far; everyone else is shuffled into pods
      const shuffled = [...decks].sort(() => Math.random() - 0.5).sort((a, b) => a.byes - b.byes);
      const sit = shuffled.slice(0, decks.length - podsPerRound * P);
      sit.forEach(x => x.byes++);
      const order = shuffled.filter(x => !sit.includes(x));
      // (a round's games on every CPU core when the browser allows it, item 170)
      const tally = (pod, players, winnerIdx) => {
        players.forEach((p, i) => {
          const x = pod[i];
          x.games++;
          x.place += p.place || 4;
          x.points += Math.max(0, 4 - (p.place || 4));
          if (winnerIdx === i) x.wins++;
        });
        played++;
        $('tourneyBar').style.width = `${(played / total) * 100}%`;
        status(`Round ${r + 1} of ${rounds} · ${played} of ${total} games`);
      };
      const name = (x, i) => x.deck.commanders[0]?.name.split(',')[0] || x.deck.deckName || `Deck ${i + 1}`;
      const jobs = [];
      for (let k = 0; k < podsPerRound; k++) for (let gi = 0; gi < perPod; gi++) {
        const pod = order.slice(k * P, k * P + P);
        jobs.push({ seed: Math.floor(Math.random() * 2 ** 31), format: formatKey, decks: pod.map(x => x.deck), styles: pod.map(x => guessStyle(x.deck)), names: pod.map(name), pod });
      }
      let onCores = false;
      try {
        onCores = await runOnCores(jobs, (res, job) => {
          if (!res.over) return;
          recordGame(gameFromSummary(res, job.decks));
          tally(job.pod, res.players, res.winner);
          if (played % 4 === 0) renderTourney(decks);
        }, { stop: () => tourneyStop });
      } catch (e) { console.warn('tournament workers failed, playing here instead', e); }
      renderTourney(decks);
      if (!onCores) for (let k = 0; k < podsPerRound && !tourneyStop; k++) {
        const pod = order.slice(k * P, k * P + P);
        for (let gi = 0; gi < perPod && !tourneyStop; gi++) {
          const g = new Game(pod.map((x, i) => ({ playerName: x.deck.commanders[0]?.name.split(',')[0] || x.deck.deckName || `Deck ${i + 1}`, deckName: x.deck.deckName, color: SEAT_COLORS[i], agent: new Agent(guessStyle(x.deck)), commanders: x.deck.commanders, learnAs: learnAs(x.deck), cards: x.deck.cards })), fast, { format: formatKey, spellbook: tableSpellbook(pod.map(x => x.deck)) });
          await g.run();
          if (!g.over) break;
          recordGame(g);
          g.players.forEach((p, i) => {
            const x = pod[i];
            x.games++;
            x.place += p.place || 4;
            x.points += Math.max(0, 4 - (p.place || 4));
            if (g.winner === p) x.wins++;
          });
          played++;
          $('tourneyBar').style.width = `${(played / total) * 100}%`;
          status(`Round ${r + 1} of ${rounds} · ${played} of ${total} games`);
          renderTourney(decks);
          await sleep(0);
        }
      }
    }
    renderTourney(decks);
    status(tourneyStop ? `Stopped after ${played} games` : `Done: ${played} games`);
  } catch (e) {
    status(`Tournament failed: ${e.message}`);
  } finally {
    $('btnTourneyRun').disabled = false;
    $('btnTourneyStop').hidden = true;
  }
}

// ---------- Friend tournaments (item 143; friendcup.js keeps the pairings and results)
const CUP = 'ct.cup';
let cupDraft = store('ct.cupDraft') || [{ name: 'You', kind: 'you', source: '' }, { name: 'Friend 1', kind: 'friend', source: 'random' }, { name: 'AI 1', kind: 'ai', source: 'random' }, { name: 'AI 2', kind: 'ai', source: 'random' }];
const CUP_KINDS = { you: 'You (this PC)', friend: 'A friend online', ai: 'AI' };
function openCup() { if (game && !clock.paused) togglePlay(); $('cupModal').hidden = false; renderCup(); }
$('btnCup').addEventListener('click', openCup);
$('btnCupClose').addEventListener('click', () => { $('cupModal').hidden = true; });
function renderCup(msg = '') {
  const cup = store(CUP);
  if (!cup) {
    const f = fmt();
    $('cupBody').innerHTML = `<table class="cup-entrants"><thead><tr><th>Player</th><th>Who plays</th><th>Deck (link, list name or <code>random</code>)</th><th></th></tr></thead><tbody>
      ${cupDraft.map((e, i) => `<tr data-i="${i}"><td><input class="input" data-f="name" maxlength="24" value="${esc(e.name)}"></td>
        <td><select class="input" data-f="kind">${Object.entries(CUP_KINDS).map(([k, l]) => `<option value="${k}" ${e.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select></td>
        <td><input class="input" data-f="source" value="${esc(e.source)}" placeholder="random"></td><td><button class="btn small ghost" data-cup="del" data-i="${i}">✕</button></td></tr>`).join('')}
      </tbody></table>
      <div class="batch-controls"><button class="btn small" data-cup="add" ${cupDraft.length >= 16 ? 'disabled' : ''}>Add player</button>
        <label>Kind <select id="cupMode" class="input"><option value="swiss">Swiss</option><option value="elim">Single elimination</option></select></label>
        <label>Rounds (Swiss) <select id="cupRounds" class="input"><option>3</option><option>4</option><option>5</option></select></label>
        <button class="btn primary" data-cup="start" ${f.manual ? 'disabled' : ''}>Start</button></div>
      <p class="muted">${f.manual ? 'Choose a rules-engine format on the setup screen first (not the manual tabletop).' : `Format: ${esc(f.name)}, pods of ${f.seats}.`} ${esc(msg)}</p>`;
    return;
  }
  const name = ei => (ei < 0 ? '<i>AI fill-in</i>' : esc(cup.entrants[ei].name));
  const people = p => p.seats.some(ei => ei >= 0 && cup.entrants[ei].kind !== 'ai');
  const pods = cup.pods.map((p, k) => `<div class="cup-pod">${p.seats.map((ei, i) => `<span>${p.places ? `<b>${p.places[i]}.</b> ` : ''}${name(ei)}</span>`).join(' · ')}
    ${p.places ? '<span class="muted">done</span>' : `<button class="btn small ${people(p) ? 'primary' : ''}" data-cup="play" data-k="${k}">${people(p) ? 'Play at the table' : 'Play at full speed'}</button>`}</div>`).join('');
  const rows = standings(cup).map((e, i) => `<tr class="${e.out ? 'muted' : ''}"><td class="num">${i + 1}</td><td>${esc(e.name)}</td><td>${CUP_KINDS[e.kind]}</td><td class="num">${e.points}</td><td class="num">${e.wins}</td><td class="num">${e.games}</td><td>${e.out ? 'out' : ''}</td></tr>`).join('');
  $('cupBody').innerHTML = `${cup.done ? `<p class="cup-champion">🏆 <b>${esc(cup.entrants[cup.champion]?.name || '')}</b> wins the tournament.</p>` : `<h3>Round ${cup.round}${cup.mode === 'swiss' ? ` of ${cup.rounds}` : ''}</h3>${pods}`}
    <div class="batch-controls">${!cup.done && cup.pods.some(p => !p.places && !people(p)) ? '<button class="btn small" data-cup="sim">Play all AI pods</button>' : ''}
      ${!cup.done && roundDone(cup) ? '<button class="btn primary" data-cup="next">Next round</button>' : ''}
      <button class="btn small" data-cup="copy">Copy standings</button><button class="btn small ghost" data-cup="end">${cup.done ? 'New tournament' : 'End the tournament'}</button></div>
    <table class="cup-standings"><thead><tr><th class="num">#</th><th>Player</th><th>Plays</th><th class="num">Points</th><th class="num">Wins</th><th class="num">Games</th><th></th></tr></thead><tbody>${rows}</tbody></table>
    <p class="muted">${esc(msg)} Points: 3 for first, then ${fmt().seats > 2 ? '2, 1, 0' : '0'} by place.</p>`;
}
$('cupBody').addEventListener('input', e => {
  const tr = e.target.closest('tr[data-i]'), f = e.target.dataset?.f;
  if (!tr || !f) return;
  cupDraft[+tr.dataset.i][f] = /** @type {HTMLInputElement} */ (e.target).value;
  store('ct.cupDraft', cupDraft);
});
$('cupBody').addEventListener('click', async e => {
  const b = e.target.closest('[data-cup]');
  if (!b) return;
  const act = b.dataset.cup;
  if (act === 'add') { cupDraft.push({ name: `AI ${cupDraft.length}`, kind: 'ai', source: 'random' }); store('ct.cupDraft', cupDraft); renderCup(); return; }
  if (act === 'del') { cupDraft.splice(+b.dataset.i, 1); store('ct.cupDraft', cupDraft); renderCup(); return; }
  if (act === 'start') {
    const entrants = cupDraft.map(x => ({ name: x.name.trim() || 'Player', kind: CUP_KINDS[x.kind] ? x.kind : 'ai', source: x.source.trim() || 'random' }));
    if (entrants.length < 4 || entrants.length > 16) { renderCup('A tournament needs 4 to 16 players.'); return; }
    const cup = newCup({ entrants, mode: $('cupMode').value, rounds: +$('cupRounds').value, pod: fmt().seats, format: formatKey });
    store(CUP, pairRound(cup));
    renderCup();
    return;
  }
  const cup = store(CUP);
  if (!cup) return;
  if (act === 'end') { if (cup.done || await askUser('End this tournament? Its results are dropped.', { title: 'End the tournament', confirm: 'End it', danger: true })) { store(CUP, null); renderCup(); } return; }
  if (act === 'copy') { navigator.clipboard?.writeText(standingsText(cup)).then(() => { b.textContent = 'Copied'; }).catch(() => {}); return; }
  if (act === 'next') { store(CUP, pairRound(cup)); renderCup(); return; }
  if (act === 'sim' || act === 'play') {
    $('cupBody').querySelectorAll('button').forEach(x => { x.disabled = true; });
    try {
      const people = p => p.seats.some(ei => ei >= 0 && cup.entrants[ei].kind !== 'ai');
      const ks = act === 'play' ? [+b.dataset.k] : cup.pods.map((p, k) => k).filter(k => !cup.pods[k].places && !people(cup.pods[k]));
      for (const k of ks) await playCupPod(k);
    } catch (err) { renderCup(`Couldn't play the pod: ${err.message}`); return; }
    renderCup();
  }
});
async function cupDecks(cup, pod, say) {
  const decks = [];
  for (const [i, ei] of pod.seats.entries()) {
    const src = ei < 0 ? 'random' : cup.entrants[ei].source;
    say(`Loading deck ${i + 1} of ${pod.seats.length}…`);
    decks.push(await loadDeck(src, m => say(`Deck ${i + 1}: ${m}`), { format: cup.format }));
  }
  return decks;
}
async function playCupPod(k) {
  const cup = store(CUP), pod = cup.pods[k];
  const say = t => { const m = $('cupBody').querySelector('.muted:last-child'); if (m) m.textContent = t; };
  if (cup.format !== formatKey) setFormat(cup.format, { quiet: true });
  const decks = await cupDecks(cup, pod, say);
  const seatName = (ei, i) => (ei < 0 ? `AI fill-in ${i + 1}` : cup.entrants[ei].name);
  const record = g => {
    const c = store(CUP);
    if (!c || c.round !== cup.round) return;
    recordPod(c, k, g.players.map(p => (g.winner === p ? 1 : p.place || 2)), g.players.map(p => p.life));
    store(CUP, c);
    // (a friend tournament won by a seat you play counts for the "Champion of Friends" badge)
    if (c.done && c.entrants[c.champion]?.kind === 'you') { store('ct.cupWon', Date.now()); checkBadges(); }
  };
  const people = pod.seats.some(ei => ei >= 0 && cup.entrants[ei].kind !== 'ai');
  if (!people) {
    // (AI players only: at full speed, off screen)
    const g = new Game(decks.map((d, i) => ({ playerName: seatName(pod.seats[i], i), deckName: d.deckName, color: SEAT_COLORS[i], agent: new Agent(guessStyle(d)), commanders: d.commanders, learnAs: learnAs(d), cards: d.cards })), { beat: async () => {} }, { format: cup.format, spellbook: tableSpellbook(decks) });
    await g.run();
    record(g);
    return;
  }
  $('cupModal').hidden = true;
  $('setup').hidden = true;
  $('startMenu').hidden = true;
  match = null;
  newGame({
    customSeats: pod.seats.map((ei, i) => ({ name: seatName(ei, i), deck: decks[i], style: ei >= 0 && cup.entrants[ei].kind === 'you' ? 'human' : ei >= 0 && cup.entrants[ei].kind === 'friend' ? 'remote' : guessStyle(decks[i]) })),
    format: cup.format,
    after: g => {
      record(g);
      const c = store(CUP);
      return { html: `Tournament, round ${cup.round}: <b>${esc(g.winner?.name || 'nobody')}</b> wins the pod.${c?.done ? ` 🏆 ${esc(c.entrants[c.champion]?.name || '')} wins the tournament.` : ''}`, buttons: [{ label: 'Back to the tournament', primary: true, fn: openCup }], noRematch: true };
    },
  });
}

function renderTourney(decks) {
  const rows = [...decks].filter(x => x.games).sort((a, b) => b.points / b.games - a.points / a.games || b.wins - a.wins);
  $('tourneyResults').innerHTML = `<table>
    <thead><tr><th class="num">#</th><th>Deck</th><th class="num">Games</th><th class="num">Wins</th><th>Win rate</th><th class="num">Avg place</th><th class="num">Points / game</th><th class="num">Byes</th></tr></thead>
    <tbody>${rows.map((x, i) => {
      const pct = (x.wins / x.games) * 100;
      return `<tr style="--pc:${SEAT_COLORS[i % 4]}"><td class="num">${i + 1}</td><td title="${esc(x.deck.deckName)}">${esc(x.deck.deckName.slice(0, 40))}</td><td class="num">${x.games}</td><td class="num">${x.wins}</td>
        <td><span class="bar" style="width:${Math.max(2, pct * 1.2)}px"></span>${pct.toFixed(0)}%</td><td class="num">${(x.place / x.games).toFixed(2)}</td><td class="num">${(x.points / x.games).toFixed(2)}</td><td class="num">${x.byes}</td></tr>`;
    }).join('')}</tbody></table>
    <p class="muted">Ranked by points per game. In a four-player game a random deck averages 1.5 points and wins 25% of the time.</p>`;
}

// Exit: stop the game and shut down the local PowerShell server
$('btnExit').addEventListener('click', () => {
  if (game && !clock.paused) togglePlay();
  $('exitModal').hidden = false;
});
$('btnExitCancel').addEventListener('click', () => { $('exitModal').hidden = true; });
$('btnExitConfirm').addEventListener('click', async () => {
  clock?.abort();
  $('exitModal').hidden = true;
  let ok = false;
  try { ok = (await fetch('/api/exit', { method: 'POST', headers: { 'X-Spellbook-Table': 'exit', 'X-Commander-Table': 'exit' } })).ok; } catch { /* server already gone */ }
  if (!ok) $('goodbyeMsg').textContent = "Spellbook Table didn't answer, so it may already be stopped. If its window is still open, close it.";
  $('goodbye').hidden = false;
});

// Undo your last decision: the game is rebuilt from its seed with every earlier answer replayed
function undo() {
  if (!(setup?.human >= 0) || !setup.decisions.length) return;
  // (no take-backs in a ranked game)
  if (setup.ranked && !setup.progressed) return;
  undoFrom('h', setup.decisions.length - 1);
}
// Every live answer in order ({ who: 'h' or a friend's seat, i: index in that record }), so undoing one
// answer also drops everything anyone answered after it (those questions may not come up again)
function noteAnswer(who, i) {
  if (typeof who === 'number') lastAnswer14[who] = Date.now();
  (setup.order ||= []).push({ who, i });
  // (item 2184) a new answer replaces what Redo would bring back
  if (!redoing) { redoStack.length = 0; $('tlRedo').hidden = true; }
  autosave();
}
// (Round 12, item 2184) Redo: each Undo keeps the answers as they were, and Redo puts them back and plays on
/** @type {{ decisions: any[], remoteDecisions: any, order: any[] }[]} */
const redoStack = [];
let redoing = false;
function redo() {
  if (!setup || !redoStack.length) return;
  const snap = redoStack.pop();
  setup.decisions.length = 0; setup.decisions.push(...snap.decisions);
  setup.remoteDecisions = snap.remoteDecisions;
  setup.order = snap.order;
  $('results').hidden = true;
  redoing = true;
  try { newGame({ replay: true, untilLive: true }); } finally { redoing = false; }
}
function recordOf(who) { return who === 'h' ? setup.decisions : setup.remoteDecisions[who]; }
function undoFrom(who, i) {
  redoStack.push(JSON.parse(JSON.stringify({ decisions: setup.decisions, remoteDecisions: setup.remoteDecisions || {}, order: setup.order || [] })));
  if (redoStack.length > 50) redoStack.shift();
  const order = setup.order || [];
  const at = order.findIndex(x => x.who === who && x.i === i);
  for (const x of at >= 0 ? order.slice(at) : [{ who, i }]) {
    const rec = recordOf(x.who);
    if (rec && rec.length > x.i) rec.length = x.i;
  }
  if (at >= 0) order.length = at;
  $('results').hidden = true;
  newGame({ replay: true, untilLive: true });
}
function answerUndo(allow) {
  const seat = $('undoAsk').dataset.seat;
  $('undoAsk').hidden = true;
  $('undoAsk').dataset.seat = '';
  room.undoAck(seat, allow);
  if (allow) friendUndo(+seat);
}
$('btnUndoAllow').addEventListener('click', () => answerUndo(true));
$('btnUndoDeny').addEventListener('click', () => answerUndo(false));
// A friend asked to take back their last decision: the host allows it (or not)
function friendUndo(seat) {
  const rec = setup?.remoteDecisions?.[seat];
  if (!rec?.length) return;
  undoFrom(seat, rec.length - 1);
  game?.log(`${esc(setup.seats[seat].name)}'s last decision is taken back`, { kind: 'minor' });
}
$('tlUndo').addEventListener('click', undo);
$('tlRedo').addEventListener('click', redo);
$('btnTakeBack').addEventListener('click', undo);
// Concede (104.3a): your seat leaves the game; with several people at this PC, the seat being asked right now
$('tlConcede').addEventListener('click', async () => {
  if (!game || game.over) return;
  const seat = humanUI.askerIdx() >= 0 ? humanUI.askerIdx() : setup.human;
  const p = game.players[seat];
  if (!p || p.lost || p.conceded) return;
  const others = game.alive().length - 1;
  // (Round 12, item 2191) two clear choices: concede and watch the rest, or concede and leave the table
  const a = await askUser(`${p.name} leaves the game${others > 1 ? '; the other players play on' : ' and the game ends'}. This can be undone with Undo.`, { title: 'Concede this game?', confirm: 'Concede the game', also: 'Concede and leave', danger: true });
  if (!a) return;
  if (humanUI.concede(seat) && !p.conceded) notice('You concede at your next decision.');
  if (a === 'also') setTimeout(showMenu, 300);
});

document.addEventListener('keydown', e => {
  if (e.target.matches?.('input, textarea, select')) return;
  // (a window is open: its own keys come first; only the zone viewer keeps its shortcuts)
  if (modalOpen() && $('zoneModal').hidden) return;
  if (e.key === '?') { e.preventDefault(); showShortcuts(); return; }
  if (e.key === 'K' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); nextLook(); return; }
  // When it's your decision, the keys answer the action bar first
  if (humanUI.key(e)) return;
  if (e.key === 'U' || ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z')))) { e.preventDefault(); redo(); return; }
  if (e.key === 'u' || ((e.ctrlKey || e.metaKey) && e.key === 'z')) { e.preventDefault(); undo(); return; }
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  if (e.key === 'n' || e.key === 'ArrowRight') $('btnStep').click();
  // (Round 12, items 2177, 2185, 2187) M mutes, P pauses, F fast-forwards to the next turn, E passes to the end of
  // the turn when the game asks you something and offers it
  const plainKey = !e.ctrlKey && !e.metaKey && !e.altKey;
  if (plainKey && e.key.toLowerCase() === 'h' && !$('abButtons').querySelector('button')) { e.preventDefault(); prefs.stopHold = !prefs.stopHold; store('ct.prefs', prefs); notice(`Hold priority ${prefs.stopHold ? 'on' : 'off'}, from the next game.`, { ms: 2200 }); return; }
  if (e.altKey && e.key === '0' && table3d.on) { e.preventDefault(); table3d.resetView(); return; }
  if (plainKey && e.key.toLowerCase() === 'v') { e.preventDefault(); toggleBoardView(); return; }
  if (plainKey && e.key.toLowerCase() === 's' && view && game) { e.preventDefault(); view.toggleStack(); return; }
  if (plainKey && e.key.toLowerCase() === 'm') { e.preventDefault(); setSound(!prefs.sound); return; }
  if (plainKey && e.key.toLowerCase() === 'p' && game) { e.preventDefault(); togglePlay(); return; }
  if (plainKey && e.key.toLowerCase() === 'f' && game && !game.over) { e.preventDefault(); $('tlNext').click(); return; }
  if (plainKey && e.key.toLowerCase() === 'e') {
    const b = [...$('abButtons').querySelectorAll('button')].find(x => !x.hidden && /^(Pass to end of turn|End turn)/.test(x.textContent || ''));
    if (b) { e.preventDefault(); b.click(); return; }
  }
  // Your own zones: G graveyard, X exile, L library, Esc closes
  const me = game?.players[setup?.human ?? -1];
  const zone = { g: 'graveyard', x: 'exile', l: 'library' }[e.key.toLowerCase()];
  if (zone && me && view && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); view.openZone(me, zone); }
  if (e.key === 'Escape' && !$('zoneModal').hidden) $('zoneModal').hidden = true;
});

// Tabs + rules panel
document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
function showTab(name) {
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('active', x.dataset.tab === name));
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x.id === `tab-${name}`));
}
document.addEventListener('click', e => {
  const r = e.target.closest('[data-rule]');
  if (!r) return;
  showTab('rules');
  $('rulesSearch').value = r.dataset.rule;
  searchRules();
});

let rulesTimer;
$('rulesSearch').addEventListener('input', () => { clearTimeout(rulesTimer); rulesTimer = setTimeout(searchRules, 150); });
function highlight(text, q) {
  let h = esc(text);
  if (/^\d/.test(q)) return h;
  for (const w of q.toLowerCase().split(/\s+/).filter(x => x.length > 1)) h = h.replace(new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark>$1</mark>');
  return h;
}
function searchRules() {
  const q = $('rulesSearch').value;
  const out = $('rulesResults');
  if (!Rules.loaded) { out.innerHTML = ''; return; }
  const { rules, glossary } = Rules.search(q);
  out.innerHTML = glossary.map(g => `<div class="gl"><b>${esc(g.term)}</b>${highlight(g.def, q)}</div>`).join('')
    + rules.map(r => `<div class="ri ${/^\d{3}(\.\d+)?$/.test(r.id) ? 'head' : ''}"><span class="rid" data-rule="${r.id}">${r.id}</span>${highlight(r.text, q)}</div>`).join('')
    + (q && !rules.length && !glossary.length ? emptyState('No matches', 'Try a rule number like 702.19, or a single word.') : '');
}

// Rules glossary (item 181): hover a keyword in the log or a card's text for its Comprehensive Rules entry
{
  const tip = document.createElement('div');
  tip.className = 'kw-tooltip';
  tip.hidden = true;
  document.body.append(tip);
  document.addEventListener('mouseover', e => {
    const k = /** @type {HTMLElement | null} */ (/** @type {any} */ (e.target).closest?.('.kw-tip'));
    if (!k) { tip.hidden = true; return; }
    const r = Rules.get(k.dataset.kw), a = Rules.get(`${k.dataset.kw}a`);
    if (!r) return;
    tip.innerHTML = `<b>${esc(r.text)}</b> <span class="muted">${esc(k.dataset.kw)}</span><div>${esc((a?.text || '').slice(0, 420))}${(a?.text || '').length > 420 ? '…' : ''}</div>`;
    const b = k.getBoundingClientRect();
    tip.hidden = false;
    tip.style.left = `${Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, b.left))}px`;
    tip.style.top = `${b.bottom + 6 + tip.offsetHeight > innerHeight ? b.top - tip.offsetHeight - 6 : b.bottom + 6}px`;
  });
}
Rules.load().then(() => {
  if (Rules.loaded) {
    $('rulesMeta').innerHTML = `${numText(Rules.entries.length)} rules and ${Rules.glossary.length} glossary terms${Rules.effective ? `, effective ${esc(Rules.effective)}` : ''}. ${Rules.source ? `<a href="${esc(Rules.source)}" target="_blank" rel="noopener">Source</a>` : ''}`;
    if (!$('rulesSearch').value) { $('rulesSearch').value = '903'; }
    searchRules();
  } else {
    $('rulesMeta').textContent = `Couldn't load the Comprehensive Rules: ${Rules.error}. Open the game with Spellbook Table.exe (or start.bat) so it can download them.`;
  }
});

installPreview(iid => game?.objects.get(iid));
if (UITEST) /** @type {any} */ (window).ctTest = { counters: () => import('./counterkit.js'), startPuzzle, humanUI, prefs, applyDisplay: () => applyDisplay(), game: () => game, view: () => view, clock: () => clock, setup: () => setup, room: () => room, table3d, inspect3, replay: () => replayData(), loadReplay: (/** @type {any} */ d) => loadReplayData(d) };
// (1.55.0) a card picture that fails to load is replaced by the card's face in words (the card is found by the data-iid
// of the element holding the picture, or by the card the preview is showing)
installImageFallback((host, img) => {
  const iid = host ? +(host.dataset.iid || 0) : +(img.closest('#preview')?.dataset.for || 0);
  const o = iid ? game?.objects.get(iid) : null;
  return o && !o.faceDown ? o.card : null;
});
const openDetails = installDetails(iid => game?.objects.get(iid), () => view);
renderSeats();
if (location.protocol === 'file:') $('setupStatus').textContent = 'Open this game with Spellbook Table.exe or start.bat. Deck import needs its local server.';
// First visit: a short tour of the setup screen (remembered; the Tour button shows it again)
// ---------- Learn to play (tutorial.js): lessons with a coach beside the table
document.addEventListener('click', e => { if (e.target.id === 'btnCoachHide') $('coach').hidden = true; });
function renderLearn() {
  const done = lessonsDone();
  $('learnList').innerHTML = LESSONS.map((l, i) => {
    const next = !done[l.id] && LESSONS.slice(0, i).every(x => done[x.id]);
    return `<div class="standing"><div class="place">${done[l.id] ? '✔' : i + 1}</div><div class="meta"><b>${esc(l.name)}</b><br><span class="muted">Goal: ${esc(l.goal)}</span></div><button class="btn small ${next ? 'primary' : ''}" data-lesson="${i}">${done[l.id] ? 'Again' : 'Start'}</button></div>`;
  }).join('');
}
function startLesson(i) {
  const l = LESSONS[i];
  startPuzzle(lessonPuzzle(l), {
    coach: coachHtml(l, i),
    // (the stack and priority lessons: you are asked before your own spell resolves)
    ...(l.hold ? { stopOpts: { stops: {}, full: false, orderTriggers: false, hold: true } } : {}),
    after: g => {
      const ok = g.winner === g.players[0];
      if (ok) markLesson(l.id);
      const next = LESSONS[i + 1];
      return {
        html: ok ? `✔ <b>Lesson complete.</b> ${next ? `Next up: ${esc(next.name)}.` : 'That was the last lesson: you know enough to play a real game. Try "Seat a cEDH table", a random deck, or the Story.'}` : 'Not quite this time. The coach’s steps are still beside the table; try again.',
        buttons: [...(ok && next ? [{ label: `Next lesson: ${next.name}`, primary: true, fn: () => startLesson(i + 1) }] : []), { label: 'Try again', primary: !ok, fn: () => startLesson(i) }, { label: 'All lessons', fn: () => { renderLearn(); $('learnModal').hidden = false; } }],
      };
    },
  }, t => { $('learnStatus').textContent = t; }).catch(err => { $('learnStatus').textContent = `Couldn't start the lesson: ${err.message}`; });
}
$('btnLearn').addEventListener('click', () => { renderLearn(); $('learnModal').hidden = false; });
$('btnLearnClose').addEventListener('click', () => { $('learnModal').hidden = true; });
$('learnList').addEventListener('click', e => { const b = e.target.closest('[data-lesson]'); if (b) startLesson(+b.dataset.lesson); });

// ---------- Story (story.js): chapters of The Lantern Road
function renderStory() {
  const done = storyDone();
  $('storyList').innerHTML = CHAPTERS.map((c, i) => {
    const open = chapterOpen(i, done);
    return `<div class="story-ch ${open ? '' : 'locked'}"><h3>${esc(c.name)} ${done[c.id] ? '<span class="good">✔</span>' : ''}</h3>
      ${open ? c.story.map(p => `<p>${esc(p)}</p>`).join('') : '<p class="muted">Win the chapter before to read on.</p>'}
      ${open ? `<button class="btn small ${done[c.id] ? '' : 'primary'}" data-ch="${i}">${done[c.id] ? 'Play again' : 'Play this chapter'}</button> <span class="muted">Goal: ${esc(c.goal)}</span>` : ''}</div>`;
  }).join('');
}
function startChapter(i) {
  const c = CHAPTERS[i];
  startPuzzle(chapterPuzzle(c), {
    after: g => {
      const ok = g.winner === g.players[0];
      if (ok) markChapter(c.id);
      const next = CHAPTERS[i + 1];
      return {
        html: ok ? `✔ <b>${esc(c.name)}: won.</b> ${next ? `The road goes on: ${esc(next.name)}.` : 'The last lantern is lit again. The end, for now.'}` : 'The road is not done with you yet. Try again.',
        buttons: [...(ok && next ? [{ label: `Next: ${next.name}`, primary: true, fn: () => { renderStory(); $('storyModal').hidden = false; } }] : []), { label: 'Try again', primary: !ok, fn: () => startChapter(i) }, { label: 'All chapters', fn: () => { renderStory(); $('storyModal').hidden = false; } }],
      };
    },
  }, t => { $('storyStatus').textContent = t; }).catch(err => { $('storyStatus').textContent = `Couldn't start the chapter: ${err.message}`; });
}
$('btnStory').addEventListener('click', () => { renderStory(); $('storyModal').hidden = false; });
$('btnStoryClose').addEventListener('click', () => { $('storyModal').hidden = true; });
$('storyList').addEventListener('click', e => { const b = e.target.closest('[data-ch]'); if (b) startChapter(+b.dataset.ch); });

// ---------- Expedition (campaign.js): the roguelike
const exSay = t => { $('expeditionStatus').textContent = t; };
function openExpedition() { renderExpedition(); $('expeditionModal').hidden = false; }
$('btnExpedition').addEventListener('click', openExpedition);
$('btnExpeditionClose').addEventListener('click', () => { $('expeditionModal').hidden = true; });
async function renderExpedition() {
  const r = runState();
  const body = $('expeditionBody');
  const st = stats();
  if (!r || r.over) {
    body.innerHTML = `${r?.over ? `<div class="match-box"><b>${r.result === 'won' ? '♛ The expedition reached the summit!' : r.result === 'lost' ? 'The expedition is over.' : 'The expedition was abandoned.'}</b><br><span class="muted">${r.wins} of ${r.fights} fights won · ${esc(r.log.slice(-3).join(' '))}</span></div>` : ''}
      <p class="muted">${st.runs} expedition${st.runs === 1 ? '' : 's'} so far, ${st.won} reached the summit.</p>
      <div class="limited-start"><label>Set <select id="exSet" class="input">${SUGGESTED_SETS.map(([c, n]) => `<option value="${c}">${esc(n)}</option>`).join('')}</select></label>
      ${Object.entries(DIFFICULTY).map(([k, d]) => `<label title="${esc(d.about)}"><input type="radio" name="exDiff" value="${k}" ${k === 'normal' ? 'checked' : ''}> ${d.name}</label>`).join('')}
      <label>Modifier <select id="exMod" class="input">${Object.entries(MODIFIERS).map(([k, m]) => `<option value="${k}" title="${esc(m.about)}">${esc(m.name)}</option>`).join('')}</select></label>
      <button class="btn primary" id="btnExStart">Set out</button></div>
      <p class="muted">${Object.values(DIFFICULTY).map(d => `<b>${d.name}:</b> ${esc(d.about)}.`).join(' ')} ${Object.values(MODIFIERS).slice(1).map(m => `<b>${m.name}:</b> ${esc(m.about)}.`).join(' ')}</p>
      <p><label>Or walk a shared road: <input id="exCode" class="input" placeholder="Run code, like FDN-N-G-1A2B3C" maxlength="24"></label> <button class="btn" id="btnExCode">Set out on this road</button></p>`;
    $('btnExCode').onclick = async () => {
      const c = parseRunCode($('exCode').value);
      if (!c) { exSay('That isn\'t a run code: it looks like FDN-N-G-1A2B3C.'); return; }
      try { await startRun({ ...c, setName: SUGGESTED_SETS.find(x => x[0] === c.set)?.[1] || c.set.toUpperCase(), onStatus: exSay }); exSay(''); renderExpedition(); } catch (err) { exSay(`Couldn't set out: ${err.message}`); }
    };
    $('btnExStart').onclick = async () => {
      try {
        const set = $('exSet').value;
        await startRun({ set, setName: SUGGESTED_SETS.find(x => x[0] === set)?.[1] || set, difficulty: document.querySelector('input[name="exDiff"]:checked').value, modifier: $('exMod').value, onStatus: exSay });
        exSay('');
        renderExpedition();
      } catch (err) { exSay(`Couldn't set out: ${err.message}`); }
    };
    return;
  }
  const D = DIFFICULTY[r.difficulty];
  const head = `<div class="ex-head"><b>Act ${r.act + 1} of ${r.acts || 3}: ${esc(actName(r.act))}</b> · step ${r.step + 1} of ${r.map[r.act].length} · ${esc(r.setName)} · ${D.name}${r.modifier && r.modifier !== 'none' ? ` · ${esc(MODIFIERS[r.modifier]?.name || '')}` : ''} · run code <code>${esc(runCode(r))}</code>
    · deck: ${r.deck.length} cards + lands · ${r.wins} win${r.wins === 1 ? '' : 's'}${r.lifeNext ? ` · +${r.lifeNext} life next fight` : ''}${D.forgive ? ` · ${r.forgiven[r.act] ? 'this act’s forgiven loss is used' : 'one loss forgiven this act'}` : ''}</div>
    <div class="ex-map">${r.map.map((act, a) => `<div class="ex-act ${a === r.act ? 'now' : a < r.act ? 'past' : ''}"><small>Act ${a + 1}</small>${act.map((step, s) => `<span class="ex-step ${a === r.act && s === r.step ? 'now' : a < r.act || (a === r.act && s < r.step) ? 'past' : ''}">${step.map(k => NODE[k].icon).join(' / ')}</span>`).join('→')}</div>`).join('')}</div>`;
  // A reward waiting: one of three cards
  if (r.pending?.reward) {
    body.innerHTML = `${head}<h3>Choose a card for your deck</h3><div class="lim-grid" id="exReward"><p class="muted">Loading…</p></div><button class="btn small ghost" id="btnExSkip">Skip the reward</button>`;
    const choices = await rewardChoices(r, r.pending.reward);
    $('exReward').innerHTML = choices.map(c => `<div class="lim-card" data-name="${esc(c.name)}" title="${esc(c.name)}">${c.imgNormal ? `<img decoding="async" src="${esc(c.imgNormal)}" alt="${esc(c.name)}">` : ''}<span class="lim-name">${esc(c.name)}</span></div>`).join('');
    $('exReward').onclick = e => { const el = e.target.closest('.lim-card'); if (el) { takeReward(r, el.dataset.name); renderExpedition(); } };
    $('btnExSkip').onclick = () => { takeReward(r, null); renderExpedition(); };
    return;
  }
  const choices = currentChoices(r);
  body.innerHTML = `${head}<h3>Choose your road</h3><div class="ex-choices">${choices.map((k, i) => `<button class="ex-node" data-node="${i}"><span class="ex-icon">${NODE[k].icon}</span><b>${NODE[k].name}</b><small>${esc(NODE[k].text)}</small></button>`).join('')}</div>
    <details><summary>Your deck (${r.deck.length} cards, lands are added for each fight)</summary><p class="muted">${r.deck.map(esc).join(', ')}</p></details>
    <details><summary>The road so far</summary><p class="muted">${r.log.slice(-12).map(esc).join('<br>')}</p></details>
    <p><button class="btn small ghost" id="btnExAbandon">Abandon the expedition</button></p>`;
  $('btnExAbandon').onclick = async () => { if (await askUser('Abandon this expedition?', { title: 'Abandon the expedition', confirm: 'Abandon', danger: true })) { abandonRun(); renderExpedition(); } };
  body.querySelectorAll('[data-node]').forEach(b => b.addEventListener('click', () => goNode(r, choices[+b.dataset.node])));
}
async function goNode(r, kind) {
  const body = $('expeditionBody');
  try {
    if (kind === 'event' || kind === 'rest') return nodeChoice(r, kind);
    exSay('Building the decks…');
    const mine = await yourDeck(r, exSay);
    const rival = await rivalDeck(r, kind, exSay);
    exSay('');
    $('expeditionModal').hidden = true;
    $('setup').hidden = true;
    match = null;
    newGame({
      customSeats: [{ name: 'You', deck: mine, style: 'human' }, { name: rival.name, deck: rival.deck, style: guessStyle(rival.deck), bracket: DIFFICULTY[r.difficulty].bracket }],
      format: 'limited', lifeBonus: fightLife(r, kind),
      after: g => {
        const won = g.winner === g.players[0];
        const cur = runState();
        if (cur && cur.seed === r.seed) fightOver(cur, kind, won);
        const after = runState();
        return {
          html: won ? `✔ <b>You won the ${NODE[kind].name.toLowerCase()}.</b>${after?.over && after.result === 'won' ? ' ♛ The expedition reached the summit!' : ' Choose a card for your deck.'}` : after?.over ? '<b>The expedition is over.</b>' : 'Lost, but Easy forgives one loss this act. The road goes on.',
          buttons: [{ label: 'Back to the expedition', primary: true, fn: openExpedition }], noRematch: true,
        };
      },
    });
  } catch (err) { exSay(`Couldn't start the fight: ${err.message}`); body.querySelectorAll('button').forEach(b => { b.disabled = false; }); }
}
// Events and rest stops: choices without a fight
async function nodeChoice(r, kind) {
  const body = $('expeditionBody');
  const deckList = (n, label) => `<p class="muted">${label}</p><div class="ex-pick">${r.deck.map((c, i) => `<label><input type="checkbox" data-i="${i}"> ${esc(c)}</label>`).join('')}</div><button class="btn primary" id="btnExRemove" data-n="${n}">Leave them behind</button>`;
  const removePicked = () => [...body.querySelectorAll('.ex-pick input:checked')].map(x => r.deck[+x.dataset.i]);
  if (kind === 'rest') {
    body.innerHTML = `<h3>☕ A rest stop</h3><p>A fire, a roof, and a quiet hour. Rest, or sort through your pack.</p>
      <button class="btn primary" id="btnExRest">Rest: +3 life in the next fight</button>
      ${deckList(1, 'Or leave one card behind:')}`;
    $('btnExRest').onclick = () => { resolveEvent(r, 'life', 3); renderExpedition(); };
  } else {
    const ev = eventFor(r);
    body.innerHTML = `<h3>✦ ${esc(ev.text)}</h3><div id="exEvent"></div>`;
    const box = $('exEvent');
    if (ev.choice === 'life4' || ev.choice === 'life6') { const n = ev.choice === 'life6' ? 6 : 4; box.innerHTML = `<button class="btn primary" id="btnExOk">${n === 6 ? 'Share the road' : 'Thank the healer'}</button>`; $('btnExOk').onclick = () => { resolveEvent(r, 'life', n); renderExpedition(); }; return; }
    if (ev.choice === 'remove2') { box.innerHTML = deckList(2, 'Choose up to two cards:'); }
    if (ev.choice === 'rare' || ev.choice === 'swap') {
      const choices = await rewardChoices(r, ev.choice === 'rare' ? 'elite' : 'duel');
      box.innerHTML = `${ev.choice === 'swap' ? `<p class="muted">First choose the card you give him:</p><select id="exGive" class="input">${r.deck.map((c, i) => `<option value="${i}">${esc(c)}</option>`).join('')}</select>` : ''}
        <div class="lim-grid" id="exGain">${choices.map(c => `<div class="lim-card" data-name="${esc(c.name)}" title="${esc(c.name)}">${c.imgNormal ? `<img decoding="async" src="${esc(c.imgNormal)}" alt="">` : ''}<span class="lim-name">${esc(c.name)}</span></div>`).join('')}</div>
        <button class="btn small ghost" id="btnExPass">Walk on</button>`;
      $('exGain').onclick = e => {
        const el = e.target.closest('.lim-card');
        if (!el) return;
        if (ev.choice === 'swap') r.deck.splice(+$('exGive').value, 1);
        resolveEvent(r, 'add', el.dataset.name);
        renderExpedition();
      };
      $('btnExPass').onclick = () => { resolveEvent(r, 'life', 0); renderExpedition(); };
      return;
    }
  }
  const btn = $('btnExRemove');
  if (btn) btn.onclick = () => {
    const pick = removePicked();
    if (pick.length > +btn.dataset.n) { exSay(`Choose at most ${btn.dataset.n}.`); return; }
    if (r.deck.length - pick.length < 8) { exSay('Keep at least 8 cards besides your lands.'); return; }
    resolveEvent(r, 'remove', pick);
    renderExpedition();
  };
}

// ---------- Challenge links (challenge.js)
$('btnChallenge').addEventListener('click', () => { $('challengeStatus').textContent = ''; $('challengeModal').hidden = false; });
$('btnChallengeClose').addEventListener('click', () => { $('challengeModal').hidden = true; });
$('btnChallengeMake').addEventListener('click', async () => {
  const table = { format: formatKey, bestOf: +(prefs.bestOf || 1), seats: seats.map(s => ({ name: s.name, style: s.style === 'remote' ? 'auto' : s.style, bracket: s.bracket, source: s.deck && !/^https?:\/\//.test(s.source.trim()) && s.source.trim() ? deckText(s.deck) : s.source })) };
  const code = await encodeChallenge(table);
  $('challengeCode').value = code;
  $('challengeLink').value = challengeLink(code);
  $('challengeStatus').textContent = `${numText(code.length)} characters. The link opens on any PC running Spellbook Table.`;
});
$('btnChallengeCopy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('challengeLink').value || ''); $('challengeStatus').textContent = 'Link copied.'; } catch { $('challengeStatus').textContent = 'Couldn\'t reach the clipboard; select the link and copy it.'; }
});
$('btnChallengeOpen').addEventListener('click', () => openChallenge($('challengeCode').value).catch(err => { $('challengeStatus').textContent = `Couldn't open it: ${err.message}`; }));
const STYLE_OK = new Set(['auto', 'human', ...Object.keys(STYLES)]);
async function openChallenge(code) {
  const data = await decodeChallenge(code);
  if (data.puzzle) { $('challengeModal').hidden = true; return startPuzzle(data.puzzle); }
  const f = isFormat(data.format) ? data.format : 'commander';
  setFormat(f, { quiet: true });
  if (data.bestOf) { prefs.bestOf = data.bestOf === 3 ? 3 : 1; store('ct.prefs', prefs); syncFormatUI(); }
  (data.seats || []).slice(0, seats.length).forEach((s, i) => Object.assign(seats[i], {
    name: String(s.name || seats[i].name).slice(0, 24), style: STYLE_OK.has(s.style) ? s.style : 'auto',
    bracket: [1, 2, 3, 4, 5].includes(s.bracket) ? s.bracket : null, source: String(s.source || '').slice(0, 200000), deck: null,
  }));
  persist();
  renderSeats();
  $('challengeModal').hidden = true;
  $('setup').hidden = false;
  $('setupStatus').textContent = `Challenge loaded: ${formatOf(f).name}, ${seats.map(s => s.name).join(', ')}. Click "Load decks & shuffle up" to play it.`;
}
// A challenge link opened in the address bar (it skips the start menu)
const openedChallenge = /^#challenge=/.test(location.hash);
if (openedChallenge) {
  const code = location.hash.slice(1);
  history.replaceState(null, '', location.pathname);
  openChallenge(code).catch(err => { $('setupStatus').textContent = `Couldn't open the challenge link: ${err.message}`; });
}

// ---------- Deck builder (builder.js)
function builder(i = 0, deck = null) {
  openBuilder({
    format: formatKey, deck: deck || seats[i]?.deck || null, seats: seats.map(s => s.name), seatIndex: i,
    onUse: (text, name, seat) => { Object.assign(seats[seat], { source: text, deck: null }); persist(); renderSeats(); $('setupStatus').textContent = `${name || 'The deck'} is in ${seats[seat].name}'s seat.`; notice($('setupStatus').textContent, { tone: 'good' }); },
    onSave: async (text, name) => { try { const n = await saveDeck(name, text); $('setupStatus').textContent = `Saved "${n}" to the deck library.`; notice($('setupStatus').textContent, { tone: 'good' }); if (!$('startMenu').hidden) renderRecentDecks(); } catch (err) { $('setupStatus').textContent = `Couldn't save: ${err.message}`; notice($('setupStatus').textContent, { tone: 'bad' }); } },
  });
}
$('btnBuilder').addEventListener('click', () => builder(0));
// ---------- (Round 12, items 2319 to 2327) Host a table: the sheet fills in the setup screen, then starts or opens the lobby
function hostSheet14() {
  openHostSheet({
    rules: RULE_KEYS.map(k => ({ key: k, label: TABLE_RULES[k].label, weight: TABLE_RULES[k].weight })), chosenRules: cleanRules(prefs.tableRules),
    apply: t => {
      $('startMenu').hidden = true; document.getElementById('tablesModal')?.setAttribute('hidden', '');
      $('setup').hidden = false;
      setFormat(t.players === 2 ? 'commander1v1' : 'commander', { quiet: true });
      Object.assign(prefs, { tableName: cleanTableName(t.name), tableChat: t.chat, tableWelcome14: t.welcome, preconsOnly: !!t.precons, tableRules: t.rules, budget: t.budget || 'any', tablePower14: t.precons ? null : t.level.power });
      store('ct.prefs', prefs);
      /** @type {HTMLInputElement} */ ($('preconsOnly')).checked = !!t.precons;
      if ($('budgetMode')) /** @type {HTMLSelectElement} */ ($('budgetMode')).value = prefs.budget;
      renderTableRules();
      const tb = /** @type {HTMLSelectElement} */ ($('tableBracket'));
      if (tb) { tb.value = String(t.precons ? 2 : t.level.bracket); tb.dispatchEvent(new Event('change')); }
      seats.forEach((s, i) => { s.style = i === 0 ? 'human' : t.bots ? 'auto' : 'remote'; if (/^(random)?$/i.test(s.source.trim())) s.deck = null; });
      persist(); renderSeats();
      if (t.bots) { $('setupStatus').textContent = 'Your table: shuffling up with AI seats. Open the Invite window during the game to hand an AI seat to a friend.'; loadAll(); }
      else $('btnLobby').click();
    },
  });
}
// ---------- Build a deck (Round 12, third study: deckwiz13.js): the Wizard, tuning and the deck read-outs
function wizard(deck = null) {
  openDeckWizard({
    deck, seats: seats.map(s => s.name), avoid: cleanRules(prefs.tableRules),
    seen: libraryDecks.map(d => ({ commander: (d.cmdrs || commandersOf(d.text))[0] || '', bracket: (d.meta || deckMeta(d.text)).bracket })).filter(x => x.commander && x.bracket), help: topic => openHelp(topic), tour: () => startTour(() => {}, 'wizard'),
    loadDeck: text => loadDeck(text, () => {}, { format: 'commander' }),
    openBuilder: d => builder(0, d),
    by: () => seats.find(x => x.style === 'human')?.name || '',
    ub: on => { prefs.noUB14 = !on; store('ct.prefs', prefs); },
    priced: (name, total) => { if (name && Number.isFinite(total)) deckTotals14.set(name, total); },
    tour14: () => { if (!store('ct.tour14deck') && !UITEST) { store('ct.tour14deck', 1); setTimeout(() => startTour(() => {}, 'deck'), 600); } },
    // (item 2394) example decks for a strategy: the library's Explore tab searched for it
    example: word => { libTab = 'explore'; /** @type {HTMLInputElement} */ ($('librarySearch')).value = String(word || '').replace(/s$/, ''); $('btnLibrary').click(); },
    keep: (text, name) => { keepSaved(name, text, 'the deck page'); notice(`Kept "${name}" in Library → Saved.`, { tone: 'good' }); },
    onUse: (text, name, seat) => { Object.assign(seats[seat], { source: text, deck: null }); persist(); renderSeats(); notice(`${name || 'The deck'} is in ${seats[seat].name}'s seat.`, { tone: 'good' }); },
    onSave: async (text, name) => { try { const n = await saveDeck(name, text); notice(`Saved "${n}" to the deck library.`, { tone: 'good' }); if (!$('startMenu').hidden) renderRecentDecks(); return n; } catch (err) { notice(`Couldn't save: ${err.message}`, { tone: 'bad' }); return null; } },
  });
}
// (item 2294) a share link opens the deck on the deck page
async function openSharedDeck() {
  const packed = deckFromHash(location.hash);
  if (!packed) return;
  history.replaceState(null, '', location.pathname + location.search);
  const got = await unpackDeck(packed);
  if (!got) { notice("That deck link is damaged or from a newer version.", { tone: 'warn' }); return; }
  try { const d = await loadDeck(got.text, () => {}, { format: 'commander' }); if (got.name) d.deckName = got.name; keepSaved(d.deckName || 'Shared deck', got.text, got.by ? `from ${got.by}'s link` : 'a share link'); wizard(d); }
  catch (err) { notice(`Couldn't open the shared deck: ${err.message}`, { tone: 'bad' }); }
}
setTimeout(openSharedDeck, 600);
window.addEventListener('hashchange', openSharedDeck);
$('seats').addEventListener('click', e => { const b = e.target.closest('.sbuild'); if (b) builder(+b.dataset.i); });

// ---------- Tabletop (manual.js): fully manual, 2–9 players (Kingdoms 5–9 with secret roles).
// Friends online send their moves one at a time; seats played on this PC share it, and "Viewing as" picks
// whose hand and role this screen shows (nobody's, to pass the device).
let tabletop = null, ttTimer = null, tabletopInvite = false, ttViewer = -1;
const localSeats = () => seats.map((s, i) => (s.style === 'remote' ? -1 : i)).filter(i => i >= 0);
function drawTabletop() {
  if (!tabletop) return;
  const local = localSeats();
  if (!local.includes(ttViewer)) ttViewer = local.length === 1 ? local[0] : -1;
  const v = tabletop.view(ttViewer);
  // This page moves the seats played here (a friend's cards are theirs to move)
  const mineHere = a => {
    if (a.id) { const f = tabletop.find(a.id); return !!f && local.includes(f.p.idx); }
    if (a.k === 'pass' || a.k === 'phase') return local.includes(tabletop.active);
    return local.includes(a.p);
  };
  const viewers = local.length > 1 ? [{ seat: -1, name: 'Nobody (pass the device)' }, ...local.map(i => ({ seat: i, name: seats[i].name }))] : null;
  renderTabletop($('tabletopBody'), v, {
    canAct: i => local.includes(i), viewers, onView: s => { ttViewer = s; drawTabletop(); },
    act: a => { if (mineHere(a) && tabletop.apply(null, a)) { pushTabletop(); drawTabletop(); } },
  });
}
function pushTabletop() { if (!tabletop || !room.code) return; for (const i of room.seats) room.state(i, tabletop.view(i)); }
async function startTabletop(loaded = null) {
  try {
    // (the last game stops, and stops sending its table to friends: the room is the tabletop's now)
    clock?.abort();
    game = null;
    $('results').hidden = true;
    $('startMenu').hidden = true;
    const f = fmt();
    if (f.roles && (seats.length < 5 || seats.length > 9)) { $('setupStatus').textContent = 'Kingdoms needs 5 to 9 players: choose the number of players above.'; $('setup').hidden = false; return; }
    $('setupStatus').textContent = 'Loading decks for the tabletop…';
    if (loaded) tabletop = loaded;
    else for (const [i, s] of seats.entries()) if (!s.deck || (s.deck.format || 'commander') !== formatKey) await loadSeatDeck(s, msg => seatStatus(i, esc(msg)));
    if (!loaded) tabletop = new Tabletop(seats.map(s => ({ name: s.name, color: s.color, deck: s.deck, remote: s.style === 'remote' })), { life: f.manual ? +(prefs.tableLife || f.life) : f.life, kingdoms: !!f.roles });
    ttViewer = -1;
    $('setupStatus').textContent = '';
    $('setup').hidden = true;
    $('tabletop').hidden = false;
    drawTabletop();
    const friends = seats.map((s, i) => (s.style === 'remote' ? i : -1)).filter(i => i >= 0);
    $('btnTabletopInvite').hidden = !friends.length;
    if (friends.length) {
      tabletopInvite = true;
      if (!(await openRoom([...friends, -1]))) { $('tabletopNet').textContent = `Online seats need the local server (${room.error})`; return; }
      pushTabletop();
      // Friends' moves: each one numbered; the state tells them which was applied, then they send the next
      ttTimer = setInterval(async () => {
        if (!tabletop) return;
        let changed = false;
        for (const i of friends) {
          const a = await room.answer(i);
          // (a refused move is still acknowledged, so the friend's page sends the next one)
          if (a?.manual && a.seq > (tabletop.acks[i] || 0)) { tabletop.acks[i] = a.seq; tabletop.apply(i, a.act); changed = true; }
        }
        if (changed) { drawTabletop(); pushTabletop(); }
        $('tabletopNet').textContent = friends.map(i => `${seats[i].name}: ${room.seen(i) < 0 ? 'not joined' : room.seen(i) > 12 ? 'disconnected' : 'here'}`).join(' · ');
      }, 400);
    }
  } catch (err) { $('setupStatus').textContent = `Couldn't open the tabletop: ${err.message}`; $('setup').hidden = false; }
}
$('btnTabletop').addEventListener('click', () => startTabletop());
// Save and load a tabletop (item 138). The seats are set from the save: names, colors, and which are friends online
$('btnTabletopSave').addEventListener('click', () => {
  if (!tabletop) return;
  download(`tabletop-${stamp()}.json`, JSON.stringify({ tabletop: tabletop.save() }));
});
$('btnTabletopLoad').addEventListener('click', () => $('tabletopFile').click());
$('tabletopFile').addEventListener('change', async e => {
  const file = /** @type {HTMLInputElement} */ (e.target).files?.[0];
  /** @type {HTMLInputElement} */ (e.target).value = '';
  if (!file) return;
  try {
    const t = Tabletop.load(JSON.parse(await file.text()).tabletop);
    const n = t.players.length;
    if (n > allSeats.length) throw new Error(`too many players (${n})`);
    if (t.kingdoms) prefs.kingdomsMode = 'manual';
    prefs.tablePlayers = n;
    store('ct.prefs', prefs);
    setFormat(t.kingdoms ? 'kingdoms' : 'manual', { quiet: true });
    seats = allSeats.slice(0, seatCount());
    t.players.forEach((p, i) => { const s = allSeats[i]; s.name = p.name; s.color = p.color; if (p.remote) s.style = 'remote'; else if (s.style === 'remote') s.style = 'human'; });
    persist();
    renderSeats();
    await startTabletop(t);
  } catch (err) { $('setupStatus').textContent = `Couldn't load the table: ${err.message}`; }
});
$('btnTabletopInvite').addEventListener('click', () => showInvite());
$('btnTabletopClose').addEventListener('click', async () => {
  if (!await askUser('Leave the tabletop? Use Save table first to carry on later.', { title: 'Leave the table', confirm: 'Leave' })) return;
  clearInterval(ttTimer); ttTimer = null; tabletop = null; tabletopInvite = false;
  if (room.code) room.close();
  $('tabletop').hidden = true;
  $('setup').hidden = false;
});
const toured = () => { prefs.toured = true; store('ct.prefs', prefs); };
$('btnTour').addEventListener('click', () => startTour(toured));

// ---------- New card sets (sets.js): checked once a day at startup, and from Updates
function setsHtml(r) {
  const st = setsState();
  const when = st.checkedAt ? whenText(st.checkedAt, { dateStyle: 'medium', timeStyle: 'short' }) : 'never';
  const line = s => `<b>${esc(s.name)}</b> (${esc(s.code.toUpperCase())}, ${esc(s.released)}, ${s.count} cards)`;
  if (!r) return `Last checked: ${when}.${st.list.length ? ` Newest: ${line(st.list.find(s => s.released <= new Date().toISOString().slice(0, 10)) || st.list[0])}.` : ''}`;
  return `${r.first ? 'First check: from now on, new sets are reported here.' : r.added.length ? `<b>New since the last check:</b> ${r.added.map(line).join(', ')}. Saved card data will be refreshed as decks need it.` : 'No new sets since the last check.'}
    ${r.upcoming.length ? `<br>Coming soon: ${r.upcoming.slice(0, 4).map(line).join(', ')}.` : ''}<br><span class="muted">Checked ${when}.</span>`;
}
$('setsAuto').checked = prefs.autoSets !== false;
$('setsAuto').addEventListener('change', e => { prefs.autoSets = e.target.checked; store('ct.prefs', prefs); });
$('btnSetsCheck').addEventListener('click', async () => {
  $('setsBody').textContent = 'Asking Scryfall…';
  try { const r = await checkSets(); $('setsBody').innerHTML = setsHtml(r); refreshSetLists(); renderMenu(r); } catch (err) { $('setsBody').textContent = `Couldn't reach Scryfall: ${err.message}`; }
});
$('btnUpdates').addEventListener('click', () => { $('setsBody').innerHTML = setsHtml(null); showBulk(); showPrints(); showImages(); showStorage(); });
// ---------- Report a problem (item 178): one file with what's needed to see the problem again (the game as a replay,
// its log, the version, the browser and the last errors), with personal details taken out. It's saved to your
// Downloads to share by hand; nothing is sent anywhere.
// (Phase 11) the errors are kept in keepsafe.js, also after the page closes, with personal details already taken out
if (!UITEST) watchErrors({ now: () => (game && !game.over ? `turn ${game.turn} of a game` : '') });
async function saveReport() {
  const note = await askUser('What went wrong? (optional: a sentence helps, and it goes in the report)', { title: 'Report a problem', input: true, confirm: 'Save the report' });
  if (note === null) return;
  if (note === null) return;
  const version = await appVersion();
  const replay = setup && game ? replayData() : null;
  // (player names become seat numbers; deck lists stay, they're needed to replay the game)
  if (replay) replay.seats = replay.seats.map((s, i) => ({ ...s, name: `Player ${i + 1}` }));
  const names = game ? game.players.map(p => p.name) : [];
  const plain = h => { let t = String(h).replace(/<[^>]+>/g, ''); names.forEach((n, i) => { if (n) t = t.split(n).join(`Player ${i + 1}`); }); return t; };
  const report = {
    app: 'spellbook-table-report', made: new Date().toISOString(), version, note: scrub(note),
    browser: navigator.userAgent.replace(/\(([^)]*)\)/, (m, inner) => `(${inner.split(';')[0]})`),
    screen: `${innerWidth}x${innerHeight}`, format: setup?.format || formatKey,
    turn: game ? `turn ${game.turn}, step ${game.steps}` : 'no game',
    errors: errorList(),
    pc: { cores: navigator.hardwareConcurrency || 0, memoryGB: /** @type {any} */ (navigator).deviceMemory || 0, heapMB: Math.round((/** @type {any} */ (performance).memory?.usedJSHeapSize || 0) / 1e6), table3d: prefs.table3d ?? 'auto', effects: prefs.fx3 ?? 'auto', online: navigator.onLine },
    // (the 3D table: what it runs on, and the last ten things it showed)
    graphics: scrub(graphicsReport(table3d, { version, agent: navigator.userAgent, look: prefs })).split('\n'), cues: stage.recent.map(c => ({ ...c, at: c.at - Math.round(performance.now()) })),
    log: game ? game.logEntries.slice(-400).map(e => scrub(plain(e.html))) : [],
    replay: replay ? JSON.parse(scrub(JSON.stringify(replay))) : null,
  };
  download(`spellbook-table-report-${stamp()}.json`, JSON.stringify(report, null, 1));
  // (Round 12, item 2279) how many problem reports you saved, for a badge in Records; only a count, kept on this PC
  store('ct.reports12', (+(store('ct.reports12') || 0) || 0) + 1);
  notice('The report is in your Downloads folder. Nothing was sent anywhere: share it by hand if you want to.', { tone: 'good' });
}
$('btnReport').addEventListener('click', saveReport);

// ---------- Scryfall's card file (bulk.js): the one that came with the game (1.93.0), or one downloaded here, which is
// then refreshed once a day at startup
function showBulk(msg) {
  const m = bulkInfo();
  const on = !!(m?.on && m.count);
  // (1.56.0) what the file in use is, how many damaged cards were left out, and why the last update didn't happen
  const extra = on ? `${m.updated ? ` Scryfall's file of ${whenText(m.updated, { dateStyle: 'medium' })}.` : ''}${m.invalid ? ` ${numText(m.invalid)} damaged cards were left out.` : ''}${m.lastError && (m.lastErrorAt || 0) > (m.at || 0) ? ` The last update failed (${m.lastError}); this file is still in use.` : ''}` : '';
  $('bulkBody').textContent = msg || (on ? (m.bundled ? `Came with the game: ${numText(m.count)} cards, works offline.${extra} It isn't refreshed by itself: "Get Scryfall's newest file" downloads today's (about 25 MB), which is then kept up to date daily.` : `Saved: ${numText(m.count)} cards, from ${whenText(m.at, { dateStyle: 'medium', timeStyle: 'short' })}.${extra}`) : 'Not downloaded: searches go to Scryfall.');
  $('btnBulk').textContent = on ? (m.bundled ? "Get Scryfall's newest file" : 'Download again now') : 'Download the card file';
  $('btnBulkOff').hidden = !on;
}
$('btnBulk').addEventListener('click', async e => {
  e.target.disabled = true;
  try { await downloadBulk(showBulk); showBulk(); }
  catch (err) { showBulk(`Couldn't get the card file: ${err.message}`); }
  e.target.disabled = false;
});
$('btnBulkOff').addEventListener('click', async () => { await removeBulk(); showBulk(); });
// The printings file (item 157)
function showPrints(msg) {
  const m = printsInfo();
  const on = !!(m?.on && m.count);
  $('printsBody').textContent = msg || (on ? (m.bundled ? `Came with the game: ${numText(m.count)} paper printings of every set, from Scryfall's file of ${whenText(m.updated, { dateStyle: 'medium' })}. Works offline; download again after a new set comes out.` : `Saved: ${numText(m.count)} printings, from ${whenText(m.at, { dateStyle: 'medium', timeStyle: 'short' })}.`) : 'Not downloaded: set searches go to Scryfall.');
  $('btnPrints').textContent = on ? 'Download again now' : 'Download the printings file';
  $('btnPrintsOff').hidden = !on;
}
$('btnPrints').addEventListener('click', async e => {
  e.target.disabled = true;
  try { await downloadPrints(showPrints); showPrints(); }
  catch (err) { showPrints(`Couldn't get the printings file: ${err.message}`); }
  e.target.disabled = false;
});
$('btnPrintsOff').addEventListener('click', async () => { await removePrints(); showPrints(); });
// Draft / Sealed and the Expedition offer the newest draftable sets too
function refreshSetLists() {
  const extra = draftableSets(10).filter(([c]) => !SUGGESTED_SETS.some(x => x[0] === c));
  if (!extra.length) return;
  const opts = list => list.map(([c, n]) => `<option value="${c}">${esc(n)} (${c.toUpperCase()})</option>`).join('');
  $('limSet').innerHTML = `<optgroup label="Newest sets">${opts(extra)}</optgroup><optgroup label="Commander pods">${opts(SUGGESTED_SETS)}</optgroup>`;
  for (const s of extra) if (!SUGGESTED_SETS.some(x => x[0] === s[0])) SUGGESTED_SETS.push(s);
}
refreshSetLists();

// ---------- Keyboard shortcuts (design roadmap item 247): one list of every key, opened with ? or from the start menu
/** @type {[string, string[][]][]} */
const SHORTCUTS = [
  ['At the table', [
    ['Space', 'Pause or resume the game'],
    ['N or →', 'One step forward while paused'],
    ['U or Ctrl+Z', 'Undo your last decision'],
    ['Shift+U or Ctrl+Y', 'Redo: bring back the decision you undid'],
    ['P', 'Pause or resume the game'],
    ['F', 'Fast-forward to the next turn'],
    ['E', 'Pass to the end of the turn (when the game asks you and offers it)'],
    ['M', 'Mute or unmute'],
    ['J', 'Emote wheel (or press and hold your avatar)'],
    ['V', 'Switch the board view: every board, or yours large'],
    ['S', 'Show or fold the stack panel'],
    ['H', 'Hold priority after your own spells (from the next game)'],
    ['G, X, L', 'Open your graveyard, exile or library'],
    ['?', 'This list'],
    ['Ctrl+K', 'Find a screen, setting, deck, card or help topic'],
    ['Shift+K', 'Change the look: Grimoire dark, Grimoire light, then each skin'],
    ['Alt+wheel, Alt+drag', 'On the 3D table: come nearer, and move the view while near'],
    ['Alt+0', 'On the 3D table: back to the whole table'],
    ['Drag ⠿ on the action bar', 'Move the bar off your cards (double-click ⠿ to put it back)'],
  ]],
  ['When the game asks you something', [
    ['Space or Enter', 'The main button (highlighted in gold)'],
    ['1 to 9', 'The first to ninth button'],
    ['A', 'Let the AI decide'],
    ['Esc', 'Cancel the choice, when it can be cancelled'],
    ['Tab, then Enter', 'Move between the cards you can choose, and choose one'],
  ]],
  ['Windows, menus and tabs', [
    ['Esc', 'Close the window or menu'],
    ['Tab and Shift+Tab', 'Move through a window (it stays inside)'],
    ['← → Home End', 'Move between tabs'],
    ['↓ ↑', 'Open a menu and move through it'],
  ]],
  ['Cards', [
    ['Right-click, or press and hold', "A card's rules text, how the game reads it, and rulings"],
    ['Enter on a card in the deck builder', 'Add a copy to the deck (Shift+Enter: to the sideboard)'],
    ['Arrow keys in the deck builder', 'Move between cards in the results'],
    ['C, I in the deck builder', 'Make the card the commander; open the card inspector'],
    ['Ctrl+Z, Ctrl+Y in the deck builder', 'Undo and redo changes to the deck'],
  ]],
];
function showShortcuts() {
  let m = $('keysModal');
  if (!m) {
    m = document.createElement('div');
    m.id = 'keysModal';
    m.className = 'modal';
    m.hidden = true;
    m.innerHTML = `<div class="modal-card results-card keys-card"><div class="modal-head"><h2>Keyboard shortcuts</h2><button class="btn ghost" id="btnKeysClose">Close</button></div>
      ${SHORTCUTS.map(([title, rows]) => `<h3>${esc(title)}</h3><table class="keys-table"><tbody>${rows.map(([k, what]) => `<tr><th scope="row"><kbd>${esc(k)}</kbd></th><td>${esc(what)}</td></tr>`).join('')}</tbody></table>`).join('')}
      <div class="modal-foot"><span class="muted">Shortcuts wait while a window is open, and while you type in a field.</span></div></div>`;
    document.body.append(m);
    m.querySelector('#btnKeysClose').addEventListener('click', () => { m.hidden = true; });
  }
  m.hidden = false;
}

// ---------- Start menu: what you see when the game opens
function showMenu() {
  for (const id of ['setup', 'results', 'learnModal', 'storyModal', 'expeditionModal', 'puzzleModal', 'limitedModal']) if ($(id)) $(id).hidden = true;
  if (game && !game.over && !clock.paused) togglePlay();
  renderMenu();
  $('startMenu').hidden = false;
}
let menuNews = null;
function renderMenu(news = menuNews) {
  menuNews = news;
  const r = runState();
  $('smExpedition').textContent = r && !r.over ? `Continue: act ${r.act + 1}, ${r.wins} win${r.wins === 1 ? '' : 's'}` : 'A solo roguelike';
  const ch = challenges();
  const open = [...ch.daily, ...ch.weekly].filter(c => !c.done).length;
  $('smProgress').textContent = `${open} challenge${open === 1 ? '' : 's'} open${ch.streak.count ? ` · ${ch.streak.count}-day streak` : ''}`;
  const items = [];
  if (news?.added?.length) items.push(`🆕 New card set${news.added.length > 1 ? 's' : ''}: ${news.added.map(s => `<b>${esc(s.name)}</b>`).join(', ')}`);
  if (news?.upcoming?.length) items.push(`Coming soon: ${news.upcoming.slice(0, 2).map(s => `${esc(s.name)} (${esc(s.released)})`).join(', ')}`);
  const done = lessonsDone();
  if (!Object.keys(done).length) items.push('New to Magic? Start with <b>Learn to play</b>.');
  $('smNews').innerHTML = items.map(x => `<div>${x}</div>`).join('');
  // Your record: counted from the saved game history and the ladder, nothing estimated
  const hist = savedGames();
  const mine = hist.filter(h => h.seats.some(x => x.you));
  const wins = mine.filter(h => h.seats[h.winner]?.you).length;
  $('smStats').innerHTML = statTiles([
    { label: 'Played', value: mine.length, title: 'Finished games with you in a seat' },
    { label: 'Wins', value: wins, tone: wins ? 'gold' : '' },
    { label: 'Win rate', value: mine.length ? `${Math.round((wins / mine.length) * 100)}%` : '–', title: 'Your wins out of the games you played' },
    { label: 'Watched', value: hist.length - mine.length, title: 'Finished games between AI pilots' },
    { label: 'Streak', value: ch.streak.count || 0, title: 'Days in a row with a challenge done' },
  ]);
  // Ranks (item 270): one chip for each format you have ranked games in
  const lad = Object.entries(ladder().formats).filter(([, f]) => f.games > 0).sort((a, b) => b[1].games - a[1].games).slice(0, 4);
  $('smRanks').innerHTML = lad.map(([k, f]) => { const r = rankOf(f.rating, f.games); return `<button class="rank-chip rank-${r.tier.toLowerCase()}" data-go="progress" title="${esc(formatOf(k).name)}: rating ${Math.round(f.rating)} after ${f.games} ranked game${f.games === 1 ? '' : 's'}">${esc(formatOf(k).name)} · ${esc(r.label)}</button>`; }).join('');
  // Continue (item 265): only things already begun and not finished
  const cont = [];
  if (r && !r.over) cont.push(['expedition', `Expedition: act ${r.act + 1}, ${r.wins} win${r.wins === 1 ? '' : 's'}`]);
  const lessonN = LESSONS.filter(l => done[l.id]).length, nextLesson = LESSONS.find(l => !done[l.id]);
  if (lessonN && nextLesson) cont.push(['learn', `Lesson ${lessonN + 1} of ${LESSONS.length}: ${nextLesson.name}`]);
  const sd = storyDone(), chN = CHAPTERS.filter(c => sd[c.id]).length, nextCh = CHAPTERS.find(c => !sd[c.id]);
  if (chN && nextCh) cont.push(['story', `Story: ${nextCh.name}`]);
  $('smContinue').hidden = !cont.length;
  $('smContinue').innerHTML = cont.length ? `<span class="muted">Continue</span>${cont.map(([go, text]) => `<button class="btn small" data-go="${go}">${esc(text)}</button>`).join('')}` : '';
  renderRecentDecks();
  renderStrip(news);
  renderAccount();
  // (Round 12, item 2396) a dot on tiles with something new since the version you last opened; it goes once you open the tile
  const fresh = new Set((prevVersion14 ? newSince(prevVersion14, TILE_SINCE) : []).filter(k => !prefs.tilesSeen14?.[`${k}@${TILE_SINCE[k]}`]));
  document.querySelectorAll('#startMenu .sm-btn[data-go]').forEach(b => { const on = fresh.has(/** @type {HTMLElement} */ (b).dataset.go || ''); b.classList.toggle('new14', on); if (on) b.setAttribute('aria-description', 'New since your last visit'); else b.removeAttribute('aria-description'); });
  $('smUpdates').textContent = news?.added?.length ? `${news.added.length} new set${news.added.length > 1 ? 's' : ''}!` : 'New card sets, game updates';
}
// (Round 12, items 2281, 2283 to 2285) the updates strip: your number one deck, the event weekend with its countdown,
// Commander Draft, the deck Wizard, what's new and a tip; one at a time, with previous / next and dots
// (item 2396) the version you last opened, taken before this start records the new one
const prevVersion14 = String(prefs.seenVersion || '');
let stripAt = 0, stripTimer = 0;
const TIPS = ['Press ? anywhere for every keyboard key.', 'Find a table lists the tables you were invited to: paste a join link there.', 'Tune on a library deck opens it with suggestions, goals and prices.', 'Space passes priority; P holds it.'];
function stripSlides(news) {
  const hist = savedGames();
  const one = numberOne(hist), ev = eventNow();
  const out = [];
  if (one) out.push({ k: 'one', html: `${one.art ? `<img src="${esc(imgUrl(one.art))}" alt="">` : ''}<span><small>Your number one</small><b>${esc(one.deck)}</b><span class="muted">${one.wins} win${one.wins === 1 ? '' : 's'} in ${one.games} game${one.games === 1 ? '' : 's'}${one.cmd ? ` · ${esc(one.cmd)}` : ''}</span><button class="btn small" data-go="progress">See your records</button></span>` });
  out.push({ k: 'event', html: `<span><small>${ev.live ? 'This weekend' : 'Coming up'}</small><b>${esc(ev.name)}</b><span class="muted">${esc(ev.text)} · ${esc(ev.countdown)}</span><button class="btn small" data-go="progress">Challenges</button></span>` });
  out.push({ k: 'draft', html: '<span><small>Commander Draft</small><b>Pick a commander, draft its deck</b><span class="muted">Thirteen packs made for your commander, alone or with friends in your lobby.</span><button class="btn small" data-go="cmddraft">Draft now</button></span>' });
  out.push({ k: 'wizard', html: '<span><small>Build a deck</small><b>A full 100 around a commander</b><span class="muted">Strategies, playstyle, bracket and budget; every card with its reason.</span><button class="btn small" data-go="wizard">Start the Wizard</button></span>' });
  if (news?.added?.length) out.push({ k: 'sets', html: `<span><small>New cards</small><b>${esc(news.added.map(x => x.name).slice(0, 2).join(', '))}</b><button class="btn small" data-go="updates">Updates</button></span>` });
  out.push({ k: 'tip', html: `<span><small>Tip</small><b>${esc(TIPS[Math.floor(Date.now() / 864e5) % TIPS.length])}</b></span>` });
  return out;
}
function renderStrip(news = menuNews) {
  const slides = stripSlides(news);
  stripAt = ((stripAt % slides.length) + slides.length) % slides.length;
  $('smSlides').innerHTML = slides.map((x, i) => `<div class="sm-slide ${i === stripAt ? 'on' : ''}" data-k="${x.k}" ${i === stripAt ? '' : 'hidden'}>${x.html}</div>`).join('');
  $('smDots').innerHTML = slides.map((x, i) => `<button class="sm-dot ${i === stripAt ? 'on' : ''}" data-dot="${i}" aria-label="Show update ${i + 1} of ${slides.length}" aria-current="${i === stripAt}"></button>`).join('');
  clearTimeout(stripTimer);
  if (!document.body.classList.contains('calm') && !prefs.lowMotion && !UITEST) stripTimer = setTimeout(() => { if (!$('startMenu').hidden && !$('smStrip').matches(':hover, :focus-within')) { stripAt++; renderStrip(); } else renderStrip(); }, 9000);
}
$('smPrev').addEventListener('click', () => { stripAt--; renderStrip(); });
$('smNext').addEventListener('click', () => { stripAt++; renderStrip(); });
$('smDots').addEventListener('click', e => { const b = /** @type {HTMLElement} */ (e.target).closest('[data-dot]'); if (b) { stripAt = +(b.dataset.dot || 0); renderStrip(); } });
// (items 2276, 2282, 2287, 2288) the account menu with no account: your name, level ring, and the places and switches
function renderAccount() {
  const hist = savedGames();
  const lv = playerLevel(hist, Object.values(store('ct.daily') || {}).filter(v => v === 'solved').length, store('ct.statsOld'));
  const name = seats.find(x => x.style === 'human')?.name || 'You';
  $('smAcctName').textContent = `${name} · level ${lv.level}`;
  $('smAcctInit').textContent = String(lv.level);
  /** @type {HTMLElement} */ ($('smAcctRing')).style.setProperty('--p', String(Math.round(lv.share * 100)));
  $('smAcctRing').title = `Level ${lv.level}: ${lv.into} of ${lv.need} points to the next`;
  $('smAcctSound').textContent = `Sound: ${!prefs.sound ? 'Muted' : prefs.soundMode === 'simple' ? 'Simple' : 'Full'}`;
  $('smAcctMute').textContent = prefs.sound ? 'Mute sounds' : 'Turn sounds on';
  const on = !!prefs.notify && typeof Notification !== 'undefined' && Notification.permission === 'granted';
  $('smBell').innerHTML = on ? SND_ICON.bell : SND_ICON.bellOff;
  $('smBell').setAttribute('aria-pressed', String(on));
  $('smBell').title = on ? 'Game notifications are on' : 'Game notifications are off';
  $('smBell').classList.toggle('on', on);
}
$('smAcct').addEventListener('click', () => { const m = $('smAcctMenu'); m.hidden = !m.hidden; $('smAcct').setAttribute('aria-expanded', String(!m.hidden)); });
document.addEventListener('click', e => { if (!/** @type {HTMLElement} */ (e.target).closest?.('.sm-acct-wrap')) { $('smAcctMenu').hidden = true; $('smAcct').setAttribute('aria-expanded', 'false'); } });
$('smAcctMenu').addEventListener('click', e => {
  const b = /** @type {HTMLElement} */ (e.target).closest('[data-acct]');
  if (!b) return;
  const k = b.dataset.acct;
  if (k === 'sound') $('soundMode').click();
  else if (k === 'mute') $('soundMute').click();
  else if (k === 'reload') location.reload();
  renderAccount();
});
$('smBell').addEventListener('click', async () => { $('btnNotify').click(); setTimeout(renderAccount, 400); setTimeout(renderAccount, 3000); });
// The newest decks in the library, with their commander and colors; a click opens the library on that deck
const SPINE = { W: 'var(--mana-w)', U: 'var(--mana-u)', B: 'var(--mana-b)', R: 'var(--mana-r)', G: 'var(--mana-g)' };
// Play, Edit and View on a recent deck. Play only seats the list; Edit and View need the cards, so they load the deck first.
async function recentDeckAct(what, name, btn) {
  let d;
  try { d = (await listDecks()).find(x => x.name === name); } catch (err) { notice(`Couldn't open the library: ${err.message}`, { tone: 'bad' }); return; }
  if (!d) { notice(`"${name}" is no longer in the library.`, { tone: 'warn' }); renderRecentDecks(); return; }
  if (what === 'play') {
    Object.assign(seats[0], { source: d.text, deck: null });
    persist(); renderSeats();
    $('startMenu').hidden = true; $('setup').hidden = false;
    $('setupStatus').textContent = `${d.name} is in seat 1. Fill the other seats, then click "Load decks & shuffle up".`;
    return;
  }
  const label = btn.textContent;
  btn.disabled = true; btn.innerHTML = '<span class="rune" aria-hidden="true"></span>';
  try {
    const deck = await loadDeck(d.text, () => {}, { format: formatKey });
    if (what === 'edit') builder(0, deck); else if (what === 'tune') wizard(deck); else showDeck({ deck });
  } catch (err) { notice(`Couldn't load "${d.name}" as a ${formatOf(formatKey).name} deck: ${err.message}`, { tone: 'bad' }); }
  btn.disabled = false; btn.textContent = label;
}
async function renderRecentDecks() {
  const box = $('smDecks');
  let list;
  try { list = await listDecks(); } catch { box.innerHTML = '<p class="muted">The deck library needs the local server.</p>'; return; }
  if (!list.length) { box.innerHTML = '<div class="empty-state"><b>No saved decks yet</b><span>Build one in the deck builder, or use Edit on a loaded seat and save it to the library.</span></div>'; return; }
  box.innerHTML = list.sort((x, y) => new Date(y.modified).getTime() - new Date(x.modified).getTime()).slice(0, 4).map(d => {
    const meta = deckMeta(d.text), cmd = commandersOf(d.text), cols = [...(meta.colors || '').toUpperCase()].filter(c => SPINE[c]);
    const spine = cols.length > 1 ? `linear-gradient(180deg, ${cols.map(c => SPINE[c]).join(', ')})` : cols.length ? SPINE[cols[0]] : 'var(--mana-c)';
    return `<div class="sm-deck"><span class="spine" style="--spine:${spine}"></span><button class="sm-deck-main" data-deck="${esc(d.name)}" title="Open the deck library on this deck"><b>${esc(d.name)}</b><small>${esc(cmd.join(' + ') || 'No commander')} · ${esc(dayText(d.modified))}</small></button><span class="sm-deck-meta">${cols.length ? symbolize(cols.map(c => `{${c}}`).join('')) : ''}</span><span class="sm-deck-acts"><button class="btn small primary" data-deck-act="play" data-name="${esc(d.name)}" title="Put this deck in seat 1 and open the setup screen">Play</button><button class="btn small" data-deck-act="edit" data-name="${esc(d.name)}" title="Open this deck in the deck builder">Edit</button><button class="btn small" data-deck-act="view" data-name="${esc(d.name)}" title="Charts, combos and checks for this deck">View</button><button class="btn small ghost" data-deck-act="tune" data-name="${esc(d.name)}" title="Suggestions, goals and read-outs for this deck">Tune</button></span></div>`;
  }).join('');
}
// Find anything (Ctrl+K, and the button on the start menu; design item 269)
const openFinder = startFinder({
  async entries() {
    const out = [], had = new Set();
    for (const b of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('#startMenu .sm-grid [data-go], #startMenu .sm-foot [data-go], #startMenu .sm-cta [data-go]'))) {
      const go = b.dataset.go || ''; if (!go || had.has(go) || b.hidden) continue; had.add(go);
      // (over a game, a place that would leave the table is not offered)
      if (game && !game.over && $('startMenu').hidden && !['help', 'display', 'keys', 'library', 'progress', 'report', 'updates', 'puzzles'].includes(go)) continue;
      out.push({ kind: 'Screen', name: b.querySelector('b')?.textContent || b.textContent?.trim() || go, note: b.querySelector('small')?.textContent || b.title, words: go, weight: 1.15, run: () => b.click() });
    }
    out.push(...settingEntries(() => $('btnDisplay').click()));
    try { for (const d of await listDecks()) out.push({ kind: 'Deck', name: d.name, note: commandersOf(d.text).join(' + '), words: commandersOf(d.text).join(' '), run: () => { $('librarySearch').value = d.name; $('btnLibrary').click(); } }); } catch { /* the library needs the local server */ }
    try { const h = await (await fetch('data/help.json')).json(); for (const s of h.sections) out.push({ kind: 'Help', name: s.title, note: s.parent || '', words: '', weight: .9, run: () => openHelp(s.title) }); } catch { /* help can't be read */ }
    return out;
  },
  async cards(q) {
    const all = await loadBulk(); if (!all) return [];
    const want = plain(q), out = [], had = new Set();
    for (const c of all) { if (!plain(c.name).includes(want) || had.has(c.name)) continue; had.add(c.name); out.push({ c, s: score(c.name, q) }); }
    return out.sort((a, b) => b.s - a.s || (a.c.edhrec_rank ?? 1e9) - (b.c.edhrec_rank ?? 1e9)).slice(0, 6).map(({ c }) => ({ kind: 'Card', name: c.name, note: c.type_line || '', run: async () => { try { const card = normalize(c); openDetails({ card, fx: card.fx || analyzeCard(card), zone: '' }); } catch (err) { notice(`Couldn't open ${c.name}: ${err.message}`, { tone: 'bad' }); } } }));
  },
});
$('smFind').addEventListener('click', openFinder);
$('startMenu').addEventListener('click', e => {
  const act = e.target.closest('[data-deck-act]');
  if (act) { recentDeckAct(act.dataset.deckAct, act.dataset.name, act); return; }
  const deckBtn = e.target.closest('[data-deck]');
  if (deckBtn) { $('librarySearch').value = deckBtn.dataset.deck; $('btnLibrary').click(); return; }
  const b = e.target.closest('[data-go]');
  if (!b) return;
  const go = b.dataset.go;
  const hide = () => { $('startMenu').hidden = true; };
  const toSetup = () => { hide(); $('setup').hidden = false; };
  if (go && TILE_SINCE[go]) { prefs.tilesSeen14 = { ...(prefs.tilesSeen14 || {}), [`${go}@${TILE_SINCE[go]}`]: 1 }; store('ct.prefs', prefs); }
  switch (go) {
    case 'play': toSetup(); if (!prefs.toured && !UITEST) setTimeout(() => startTour(toured), 400); break;
    case 'resume': {
      const a = store(AUTOSAVE);
      if (!a) { showResume(); break; }
      hide();
      loadReplayData(a, { resume: true }).catch(err => { $('setup').hidden = false; $('setupStatus').textContent = `Couldn't resume: ${err.message}`; });
      break;
    }
    case 'learn': $('btnLearn').click(); break;
    case 'story': $('btnStory').click(); break;
    case 'expedition': $('btnExpedition').click(); break;
    case 'draft': $('btnLimited').click(); break;
    case 'cmddraft': hide(); startCommanderDraft(); break;
    case 'puzzles': renderPuzzles(); $('puzzleModal').hidden = false; break;
    case 'tabletop': toSetup(); setFormat('manual', { quiet: true }); $('setupStatus').textContent = 'Manual tabletop: choose how many players, seat the decks (any seat can be a friend online), then click "Load decks & shuffle up".'; break;
    case 'kingdoms': toSetup(); setFormat('kingdoms', { quiet: true }); $('setupStatus').textContent = `Kingdoms: choose 5 to 9 players, then set each seat to you, a friend online or an AI bot (an AI style), seat Commander decks and click "Load decks & shuffle up". Roles are dealt at the table. (Table: Manual tabletop plays with no automation, people only.)`; break;
    case 'builder': builder(0); break;
    case 'wizard': wizard(); break;
    case 'tables': openTables({
      mine: myTable, rejoin: () => { const a = store(AUTOSAVE); return a?.roomKeys && !room.code ? { names: a.names || [], turn: a.turn || 1 } : null; }, draft: () => { hide(); startCommanderDraft(); }, onRejoin: () => { hide(); loadReplayData(store(AUTOSAVE), { resume: true }).catch(err => { $('setup').hidden = false; $('setupStatus').textContent = `Couldn't resume: ${err.message}`; }); }, online: () => Object.values(room.presence || {}).filter((/** @type {any} */ x) => x?.seen >= 0 && x.seen < 10).length + (room.code ? 1 : 0),
      fit: c => (seats[0]?.deck && isEdh() ? fitsTable(seats[0].deck, { bracket: c.bracket && !c.mismatch ? c.bracket : null, rules: RULE_KEYS.filter(k => c.rules.includes(TABLE_RULES[k].label)) }, estimateBracket, cs => combosIn(cs, seats[0].deck.spellbook)) : null),
      rules: RULE_KEYS.map(k => ({ label: TABLE_RULES[k].label, weight: TABLE_RULES[k].weight })),
      host: () => hostSheet14(),
      tour: () => { if (!store('ct.tour14tables') && !UITEST) { store('ct.tour14tables', 1); setTimeout(() => startTour(() => {}, 'tables'), 300); } },
      invite: () => { if (room.code) showInvite(); else { hide(); $('setup').hidden = false; } },
      dropIn: seat => { showInvite(); setTimeout(() => /** @type {HTMLElement | null} */ (document.querySelector(`[data-join12="${seat}"]`))?.click(), 50); },
    }); break;
    case 'library': $('btnLibrary').click(); break;
    case 'progress': $('btnProgress').click(); break;
    case 'help': openHelp(); break;
    case 'report': saveReport(); break;
    case 'display': $('btnDisplay').click(); break;
    case 'updates': $('btnUpdates').click(); break;
    case 'keys': showShortcuts(); break;
    case 'tour': toSetup(); startTour(toured); break;
    case 'selftest': window.open('selftest.html', '_blank'); break;
    case 'exit': $('btnExit').click(); break;
  }
});
$('btnMenu').addEventListener('click', showMenu);
$('btnSetupMenu').addEventListener('click', showMenu);
fetch('/api/update').then(r => r.json()).then(j => { $('smVersion').textContent = `Version ${j.version}`; loadedVersion = j.version; }).catch(() => {});
// (Round 12, item 2259) a newer version in the game folder: offered as a reload, but a game in progress finishes on the
// version it started on (its rules and cards stay the same to the end)
let loadedVersion = '', versionSaid = '';
setInterval(async () => {
  if (!loadedVersion || UITEST) return;
  const j = await fetch('/api/update').then(r => r.json()).catch(() => null);
  const note = versionNote(loadedVersion, j?.version, !!(game && !game.over && !setup?.replayOnly));
  if (!note || versionSaid === note.text) return;
  versionSaid = note.text;
  notice(note.text, { ms: 30000, ...(note.reload ? { action: { label: 'Reload', run: () => location.reload() } } : {}) });
}, 5 * 60 * 1000);
// A challenge link goes straight to the setup screen; otherwise the menu greets you
if (!$('setup').hidden || openedChallenge) $('startMenu').hidden = true;
menuScene = new MenuScene($('startMenu'), () => prefs);

// First-run choices (design items 362 and 434): on the very first start on this device, before the dashboard:
// language, skin, theme, text size and "new to Magic?". Everything here is also in Display. Not shown to tests.
if (firstRun && !UITEST && !navigator.webdriver && !$('startMenu').hidden) {
  const opt = (pairs, cur) => pairs.map(([v, n]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(n)}</option>`).join('');
  const m = document.createElement('div');
  m.id = 'firstRunModal'; m.className = 'modal'; m.hidden = true;
  m.innerHTML = `<div class="modal-card results-card display-card first-run" role="dialog" aria-labelledby="frTitle">
    <h2 id="frTitle">Welcome to Spellbook Table</h2>
    <p class="muted">A few choices before you start. You can change every one later in Settings → Display.</p>
    <label class="disp-row">Language <select id="frLang" class="input">${opt(Object.entries(LANGS), prefs.lang || (navigator.language || 'en').slice(0, 2))}</select></label>
    <label class="disp-row">Look <select id="frSkin" class="input">${opt(Object.entries(SKIN_NAMES).filter(([k]) => k !== 'plain'), '')}</select></label>
    <label class="disp-row">Theme <select id="frTheme" class="input">${opt([['', 'Match the system'], ['dark', 'Dark'], ['light', 'Light']], '')}</select></label>
    <label class="disp-row">Text size <select id="frText" class="input">${opt([['', 'Normal'], ['1.12', 'Large'], ['1.25', 'Larger']], '')}</select></label>
    <div class="modal-foot"><button class="btn" id="frLearn">I'm new to Magic: teach me</button> <button class="btn primary" id="frGo">Start</button></div>
  </div>`;
  document.body.append(m);
  const done = learn => {
    const lang = /** @type {HTMLSelectElement} */ ($('frLang')).value;
    const reload = lang !== (prefs.lang || 'en');
    prefs.lang = lang; prefs.welcomed = true; store('ct.prefs', prefs);
    m.hidden = true;
    if (reload) { location.reload(); return; }
    if (learn) $('btnLearn').click();
  };
  $('frSkin').addEventListener('change', e => { if (e.target.value) prefs.skin = e.target.value; else delete prefs.skin; applySkin(true); });
  $('frTheme').addEventListener('change', e => { if (e.target.value) prefs.theme = e.target.value; else delete prefs.theme; applySkin(); });
  $('frText').addEventListener('change', e => { if (e.target.value) prefs.textScale = e.target.value; else delete prefs.textScale; applyDisplay(); });
  $('frGo').addEventListener('click', () => done(false));
  $('frLearn').addEventListener('click', () => done(true));
  setTimeout(() => { m.hidden = false; $('frGo').focus(); }, 300);
}
startExtras14({ prefs, save: () => store('ct.prefs', prefs), notice, showBubble, uitest: UITEST, getGame: () => game, getSetup: () => setup,
  emote: t => { if (!reactionAllowed()) return; if (room.code) hostSay(t); else showBubble(view?.boards[setup?.human ?? -1]?.el, t); } });
installGameKeys14();
// (Round 12, item 2377) practice against your own deck: seat 1's list in every seat, the others played by the AI
$('btnPractice14').addEventListener('click', () => {
  const src = seats[0]?.source.trim();
  if (!src) { $('setupStatus').textContent = 'Put a deck in seat 1 first.'; return; }
  seats.forEach((s, i) => { if (i > 0) Object.assign(s, { source: src, deck: null, style: 'auto' }); });
  if (seats[0].style !== 'human') seats[0].style = 'human';
  persist(); renderSeats();
  $('setupStatus').textContent = 'Practice: your deck against AI copies of it. Shuffling up…';
  loadAll();
});
renderMenu();
// (1.93.0) the card database that came with the game is saved at the first start, then (1.94.0) the printings that came
// with it, then the daily refresh of a card file the player downloaded, then (1.95.0) the check for new sets
importBundled().then(n => { if (n) showBulk(); })
  .then(() => importBundledPrints()).then(n => { if (n) showPrints(); })
  .then(() => dailyBulk()).catch(() => {})
  .finally(() => startupCardCheck());

// (1.95.0) At every start, when connected: ask Scryfall for its sets, and when a set has come out since the saved card
// list (or printings) was made, download Scryfall's newest file, so the new set's cards and legalities are there.
// Offline (no connection, or Scryfall can't be reached): wait, and check as soon as the connection comes back.
// "Check for new sets at startup" in Updates turns it off. The cards saved before stay in use until a new file is whole.
let cardCheck = /** @type {Promise<void> | null} */ (null), cardWait = false;
const looksOffline = e => navigator.onLine === false || !!e?.offline || e instanceof TypeError;
function waitForConnection() {
  if (cardWait) return;
  cardWait = true;
  // (a PC that has never been online still gets the set list that came with the game, for Draft / Sealed)
  bundledSets().then(() => refreshSetLists());
  $('setsBody').textContent = 'Offline: new sets will be checked, and the card list updated, when the connection comes back.';
  const again = () => { if (!cardWait) return; cardWait = false; window.removeEventListener('online', again); stopNet(); clearInterval(retry); startupCardCheck(); };
  const stopNet = onNetStatus(s => { if (s.online) again(); });
  window.addEventListener('online', again);
  // (connected, but Scryfall couldn't be reached: tried again every 2 minutes; no connection: only the online event)
  const retry = setInterval(() => { if (navigator.onLine !== false) again(); }, 120000);
}
function startupCardCheck() {
  if (prefs.autoSets === false || cardCheck) return;
  if (navigator.onLine === false) { waitForConnection(); return; }
  cardCheck = (async () => {
    let r;
    try { r = await checkSets(); } catch (e) { if (looksOffline(e)) waitForConnection(); return; }
    $('setsBody').innerHTML = setsHtml(r);
    renderMenu(r); refreshSetLists();
    const bm = bulkInfo(), pm = printsInfo();
    const forCards = bm?.on && bm.count ? setsReleasedAfter(bm.updated) : [];
    const forPrints = pm?.on && pm.count ? setsReleasedAfter(pm.updated) : [];
    if (!forCards.length && !forPrints.length) return;
    const names = [...new Map([...forCards, ...forPrints].map(s => [s.code, s.name])).values()];
    const which = `${names.slice(0, 3).join(', ')}${names.length > 3 ? ` and ${names.length - 3} more` : ''}`;
    try {
      let done = 0;
      // (only when Scryfall's file is newer than the saved one: a release its file doesn't have yet waits for the next start)
      if (forCards.length) {
        const info = await bulkMeta('oracle-cards');
        if (info.updated_at.slice(0, 10) > String(bm.updated).slice(0, 10)) {
          notice(`New set${names.length === 1 ? '' : 's'} out: ${which}. Updating the card list…`, { ms: 6000 });
          await downloadBulk(showBulk, { info, auto: true }); showBulk(); done++;
        }
      }
      if (forPrints.length) {
        const info = await bulkMeta('default-cards');
        if (info.updated_at.slice(0, 10) > String(pm.updated).slice(0, 10)) { await downloadPrints(showPrints, { info }); showPrints(); done++; }
      }
      if (done) notice(`Card list updated for ${which}: ${numText(bulkInfo()?.count || 0)} cards${forPrints.length ? `, ${numText(printsInfo()?.count || 0)} printings` : ''}.`, { tone: 'good', ms: 7000 });
    } catch (e) {
      if (looksOffline(e)) waitForConnection();
      else notice(`The card list couldn't be updated for ${which}: ${e?.message || e}. The cards saved before are kept; it's tried again at the next start.`, { tone: 'bad', ms: 8000 });
    }
  })().finally(() => { cardCheck = null; });
}
// (1.56.0, Phase 2N) The offline chip: shown while Scryfall can't be reached (scryfall.js netStatus) or the browser has no
// connection. Saved cards, decks, pictures kept by the local server and games against the AI go on working.
const showNet = online => { $('netChip').hidden = online; };
showNet(navigator.onLine !== false);
window.addEventListener('offline', () => showNet(false));
window.addEventListener('online', () => showNet(true));
// (Phase 2O) Saved data the browser couldn't read or write (util.js store): one notice per kind, saying what was kept
const storeTold = new Set();
// ---------- Backup and repair (backup.js, Phase 9)
async function saveBackup() {
  const version = await fetch('/api/update').then(r => (r.ok ? r.json() : null)).then(j => String(j?.version || '')).catch(() => '');
  const decks = await listDecks().catch(() => null);
  const b = makeBackup(decks || [], { version });
  download(`spellbook-backup-${stamp()}.json`, JSON.stringify(b));
  $('backupStatus').textContent = `Saved: ${backupSummary({ ...b, left: [], changed: false })}.${decks ? '' : ' The deck library could not be read, so its decks are not in this file.'}`;
}
$('btnBackup').addEventListener('click', () => saveBackup().catch(err => { $('backupStatus').textContent = `Couldn't make the backup: ${err.message}`; }));
$('btnRestore').addEventListener('click', () => $('backupFile').click());
const allDecks = () => listDecks();
/** Put a backup back, after asking; what is here now is kept as a "before" backup first @param {string} text */
async function restoreFrom(text) {
  const b = readBackup(text);
  const yes = await askUser(`This backup${b.at ? ` of ${dayText(b.at)}` : ''} has ${backupSummary(b)}. Your settings, history, collection and achievements here are replaced by it. Decks are added; one with the same name keeps its list here as an earlier version. What is here now is kept as a backup first.${b.changed ? ' The file was changed since it was made.' : ''}${b.left.length ? ` Left out because they can't be read: ${b.left.slice(0, 5).join(', ')}.` : ''}`, { title: 'Restore this backup?', confirm: 'Restore', danger: true });
  if (!yes) return false;
  await autoBackup(allDecks, { kind: 'before', force: true });
  restoreData(b);
  let n = 0; const failed = [];
  for (const d of b.decks) { try { await saveDeck(d.name, d.text); n++; } catch { failed.push(d.name); } }
  reloadCollection();
  await askUser(`Restored, with ${n} deck${n === 1 ? '' : 's'}.${failed.length ? ` These decks could not be saved: ${failed.slice(0, 5).join(', ')}.` : ''} The page opens again now.`, { title: 'Backup restored', confirm: 'Open again' });
  location.reload();
  return true;
}
$('backupFile').addEventListener('change', async e => {
  const input = /** @type {HTMLInputElement} */ (e.target), file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    await restoreFrom(await file.text());
  } catch (err) { $('backupStatus').textContent = `Not restored: ${err.message}`; }
});
async function checkSaved(repair = false) {
  const found = checkData({ repair }), decks = await listDecks().catch(() => []), empty = badDecks(decks, t => parseText(t));
  if (repair) reloadCollection();
  $('backupStatus').innerHTML = (found.length ? `${repair ? 'Repaired' : 'Found'}:<ul>${found.map(x => `<li>${esc(x.what)}${repair ? '' : `: ${esc(x.fix)}`}</li>`).join('')}</ul>${repair ? '' : '<button class="btn small primary" id="btnRepair">Repair</button>'}` : 'Everything saved in this browser can be read.')
    + (empty.length ? `<p>Library decks with no cards in them: ${esc(empty.slice(0, 8).join(', '))}. Their History may hold an earlier list.</p>` : '');
  document.getElementById('btnRepair')?.addEventListener('click', () => checkSaved(true));
}
$('btnCheckData').addEventListener('click', () => checkSaved());
// (Phase 11) automatic backups and the error record (keepsafe.js) in the Updates window
async function showSafety() {
  const list = await listBackups();
  $('autoBackups').innerHTML = list.length
    ? `<ul class="auto-backups">${list.map(b => `<li>${esc(whenText(Date.parse(b.modified), { dateStyle: 'medium', timeStyle: 'short' }))}${b.name.startsWith('before-') ? ' (before a restore)' : ''} <span class="muted">${numText(Math.max(1, Math.round(b.bytes / 1024)))} KB</span> <button class="btn small" data-backup="${esc(b.name)}">Restore…</button></li>`).join('')}</ul>`
    : '<p>None yet. The first is made once you have decks, games or a collection to keep.</p>';
  const errs = errorList(), KINDS = { error: 'Error', warning: 'Warning', network: 'Request failed', stall: 'Stall', ended: 'Sudden end' };
  $('errorBody').innerHTML = errs.length
    ? `<details><summary>${errs.length} kept, the last ${esc(whenText(errs[0].at, { dateStyle: 'medium', timeStyle: 'short' }))}</summary><ul class="error-list">${errs.map(e => `<li><b>${/** @type {any} */ (KINDS)[e.kind] || 'Note'}</b>${e.n > 1 ? ` ×${e.n}` : ''} <span class="muted">${esc(whenText(e.at, { dateStyle: 'short', timeStyle: 'short' }))}</span><br>${esc(e.text.slice(0, 300))}</li>`).join('')}</ul></details>`
    : '<p>Nothing has gone wrong since this was last cleared.</p>';
  $('btnErrClear').hidden = !errs.length;
}
$('btnUpdates').addEventListener('click', () => showSafety());
$('autoBackups').addEventListener('click', async e => {
  const b = /** @type {HTMLElement} */ (e.target).closest?.('[data-backup]');
  if (!(b instanceof HTMLElement)) return;
  try { await restoreFrom(await getBackup(b.dataset.backup || '')); } catch (err) { $('backupStatus').textContent = `Not restored: ${err.message}`; }
});
$('btnErrClear').addEventListener('click', () => { clearErrors(); showSafety(); });
$('btnErrReport').addEventListener('click', () => saveReport());
const autoBox = /** @type {HTMLInputElement} */ ($('autoBackupOn'));
autoBox.checked = prefs.autoBackup !== false;
autoBox.addEventListener('change', () => { if (autoBox.checked) delete prefs.autoBackup; else prefs.autoBackup = false; store('ct.prefs', prefs); });
const backUp = () => { if (prefs.autoBackup !== false && !UITEST) return autoBackup(allDecks); };
if (!UITEST) {
  // (once things are quiet after the start, then every ten minutes; nothing is written unless something changed. The mark in
  // ct.autoBackup says this profile has its own backups, so it is set only after the offer below had its chance)
  setTimeout(backUp, 45000); setInterval(backUp, 600000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) backUp(); });
  // A profile with nothing in it, while backups exist (another browser, a cleared or damaged profile): offer the newest
  listBackups().then(l => {
    const b = backupToOffer(l);
    if (!b) return;
    notice(`This browser has no saved games of its own, but a backup of ${dayText(Date.parse(b.modified))} was found.`, { ms: 60000, action: { label: 'Restore it…', run: () => getBackup(b.name).then(restoreFrom).catch(err => notice(`Not restored: ${err.message}`, { tone: 'warn' })) } });
  });
}
// (looked at once when the page starts; nothing is changed without a click)
if (!UITEST) setTimeout(() => { try { const n = checkData().length; if (n) notice(`${n} saved record${n === 1 ? '' : 's'} can't be read properly.`, { tone: 'warn', ms: 12000, action: { label: 'Repair', run: () => { const r = checkData({ repair: true }); reloadCollection(); notice(`Repaired: ${r.map(x => x.what).join('; ')}.`); } } }); } catch { /* storage blocked */ } }, 4000);
window.addEventListener('ct-store', e => {
  const d = /** @type {CustomEvent} */ (e).detail || {};
  const kind = d.kind === 'failed' ? (d.quota ? 'quota' : 'failed') : 'damaged';
  if (storeTold.has(kind)) return;
  storeTold.add(kind);
  notice(kind === 'quota' ? "The browser's storage for this game is full: the last change wasn't saved, and what was saved before is kept. Storage (in the menu) shows what takes the room."
    : kind === 'failed' ? "A change couldn't be saved by the browser; what was saved before is kept."
    : 'Some saved data could not be read and was left out (defaults are used instead). Nothing was deleted.', { tone: 'bad', ms: 7000 });
});
onNetStatus(s => {
  showNet(s.online);
  notice(s.online ? 'Scryfall can be reached again.' : `Scryfall can't be reached (${s.lastError}). Saved cards and decks still work.`, { tone: s.online ? 'good' : 'bad', ms: 4000 });
});

startModals();

installLifeHistory(() => view);

// ---------- the log as a drawer on small screens (design roadmap item 364)
// Under 1150px the boards are one column and the log used to sit below all of them. There it slides over the table
// from a button instead; the button shows a dot when lines have arrived while it was shut.
{
  const small = matchMedia('(max-width: 1150px)');
  const btn = $('btnLogDrawer');
  const shut = (focus = true) => { document.body.classList.remove('log-open'); btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus({ preventScroll: true }); };
  document.body.classList.add('has-drawer');
  btn.addEventListener('click', () => {
    if (document.body.classList.contains('log-open')) { shut(); return; }
    document.body.classList.add('log-open');
    btn.classList.remove('unread');
    btn.setAttribute('aria-expanded', 'true');
    $('log').scrollTop = $('log').scrollHeight;
    $('btnLogShut').focus({ preventScroll: true });
  });
  $('btnLogShut').addEventListener('click', () => shut());
  $('logScrim').addEventListener('click', () => shut());
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('log-open') && !modalOpen()) { e.preventDefault(); shut(); } });
  small.addEventListener('change', () => { if (!small.matches) shut(false); });
  new MutationObserver(list => {
    if (small.matches && !document.body.classList.contains('log-open') && list.some(m => m.addedNodes.length)) btn.classList.add('unread');
  }).observe($('log'), { childList: true });
}

// (Round 12, item 2194) after "Reload the page", go straight back to the saved game
try {
  if (sessionStorage.getItem('ct.reloadResume')) {
    sessionStorage.removeItem('ct.reloadResume');
    if (!$('smResume').hidden) setTimeout(() => $('smResume').click(), 300);
  }
} catch { /* private mode: the start menu still offers Resume */ }
