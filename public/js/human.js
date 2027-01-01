// A seat played by you. The engine asks this agent for the same decisions it asks the AI pilots;
// the important ones (main phase plays, attacks, blocks, responses, mulligans, truces) wait for
// your clicks, and routine choices (what to discard, trigger targets, tutors) use the AI's pick.
import { Agent } from './ai.js';
import { others70, reactive70, spells70 } from './play70.js';
import { defaultPick } from './net.js';
import { DUNGEONS } from './dungeons.js';
import { canMomir, momirMaxX, momirActivate, MOMIR_TEXT } from './momir.js';
import { parseCost } from './basics.js';
import { loopColors } from './mana.js';
import { enchantOk61 } from './zones.js';
import { needsTarget, needsTargetIn, costText } from './effects.js';
import { esc, makeRng, plainOf, sleep, symbolize } from './util.js';
import { readHand, handReadHtml, handFanHtml } from './handread.js';
import { DEALS } from './opening12.js';
import { targetFits, legalTargets, tutorFits, modeLegal58, modeCount58 } from './resolve.js';
import { canAnnounce, announceLabel, announceHuman } from './kingdomsPlay.js';
import { loyal73 } from './play73.js';
import { attackPlanner, declToRecord, recordToDecl } from './attackplan.js';
import { blockPlanner, blocksToRecord, recordToBlocks } from './blockplan.js';
import { aiBands36, validBand36 } from './combat.js';
import { runLoopBlock, loopPanel, previewLoop, LoopProgress, actionText, clampReps } from './looprun.js';
import { noCrew78 } from './play78.js';

// The page says it is waiting for the person: a class on the body (the stylesheet lights their board) and the tab's title
const PAGE_TITLE = typeof document !== 'undefined' ? document.title : '';
// (read from the action bar itself, so it can't get out of step however a prompt ends)
// (Round 12, items 2175 and 2176) whoever wants to know when a decision opens: main.js plays a chime and, with the
// page hidden, shows a notification. Called once per decision that opens, never for recorded answers.
/** @type {((on: boolean) => void) | null} */
let onYourMove = null;
/** @param {((on: boolean) => void) | null} fn */
export function setYourMoveHook(fn) { onYourMove = fn; }
let wasOn = false;
function yourMove() {
  if (typeof document === 'undefined') return;
  const bar = document.getElementById('actionBar');
  const on = !!bar && !bar.hidden;
  document.body.classList.toggle('your-move', on);
  document.title = on ? `● Your move · ${PAGE_TITLE}` : PAGE_TITLE;
  if (on !== wasOn) { wasOn = on; try { onYourMove?.(on); } catch { /* a hook's problem isn't the game's */ } }
}

const instantSpeed = o => !o.ownerP?.sorceryLocked && (o.fx.type.instant || o.fx.kw.has('flash')
  || (!o.fx.type.land && (!!o.ownerP?.flashNow || !!o.ownerP?.battlefield.some(x => x.fx.flashGrant === 'any' || (x.fx.flashGrant === 'noncreature' && !o.fx.type.creature)))));

// The action bar plus "click a card / click a player" picking
export class HumanUI {
  constructor() {
    // (the seat answering now in a hotseat game, and the page's hook that records each answer)
    /** @type {number | null} */ this.seat = null;
    /** @type {((who: any, i: number) => void) | null} */ this.onRecord = null;
    /** @type {(() => void) | null} a recorded answer was updated (the page saves the game) */ this.onAmend = null;
    this.bar = document.getElementById('actionBar');
    this.text = document.getElementById('abText');
    this.buttons = document.getElementById('abButtons');
    this.pending = null;
    document.addEventListener('click', e => {
      if (!this.pending) return;
      // (item 2188) the click that ends a drag to play is not an answer
      if (Date.now() < (this.dragEnd || 0)) { e.preventDefault(); e.stopPropagation(); return; }
      const card = e.target.closest('[data-iid]');
      // (a panel in the bar, such as the attack planner, takes the clicks on the cards it offers without answering)
      if (card?.closest('.ab-panel')) return;
      if (card && this.pending.onObj && this.pending.objs.has(+card.dataset.iid)) { e.preventDefault(); e.stopPropagation(); this.pending.onObj(this.pending.objs.get(+card.dataset.iid)); return; }
      if (card && this.pending.objs.has(+card.dataset.iid)) { e.preventDefault(); e.stopPropagation(); return this.finish({ obj: this.pending.objs.get(+card.dataset.iid) }); }
      const board = e.target.closest('.board[data-player]');
      if (board && this.pending.players.has(+board.dataset.player) && !card) return this.finish({ player: +board.dataset.player });
    }, true);
    // Payment preview (item 120): hovering a card you can cast right now outlines the lands and mana sources the
    // automatic payment would tap. (To pay with others, tap those by hand first: tapped mana is spent first.)
    const clearTaps = () => document.querySelectorAll('.card.will-tap').forEach(el => el.classList.remove('will-tap'));
    document.addEventListener('pointerover', e => {
      const el = /** @type {HTMLElement | null} */ (/** @type {any} */ (e.target).closest?.('.card[data-iid]'));
      if (!el || !this.pending || !this.game || !this.view) return;
      const o = this.pending.objs.get(+el.dataset.iid);
      if (!o || o.zone === 'battlefield' || o.fx.type.land) return;
      const g = this.game, p = g.players[o.owner];
      try {
        const mode = g.castMode(p, o);
        if (!mode) return;
        const { c, extra } = mode.alt ? { c: g.altCost(o, mode.alt), extra: 0 } : g.costOf(p, o);
        const plan = g.planPayment(p, c, extra);
        clearTaps();
        for (const s of plan?.srcs || []) this.view.cards.get(s.iid)?.classList.add('will-tap');
      } catch { /* a preview never gets in the way */ }
    }, true);
    document.addEventListener('pointerout', e => { if (/** @type {any} */ (e.target).closest?.('.card[data-iid]')) clearTaps(); }, true);
    // (Round 12, item 2188) Drag to play: in your main phase, drop a playable card from your hand on the table to play
    // it; drop it on a permanent and, if the spell then asks for a target that includes it, that is the answer. Both are
    // recorded as the same clicks, so replays don't change.
    let play = null;
    document.addEventListener('pointerdown', e => {
      const card = /** @type {HTMLElement | null} */ (/** @type {any} */ (e.target).closest?.('.handrow [data-iid]'));
      const o = card && this.pending?.objs.get(+card.dataset.iid);
      play = o && o.zone === 'hand' && /main phase|Respond|you may (cast|play)/i.test(this.text.textContent || '') ? { iid: o.iid, x: e.clientX, y: e.clientY } : null;
    }, true);
    // (Round 12, item 2300) a card picked up says how to drop it, and that dropping it anywhere else puts it back
    let hint = /** @type {HTMLElement | null} */ (null);
    document.addEventListener('pointermove', e => {
      if (!play || Math.hypot(e.clientX - play.x, e.clientY - play.y) < 40) return;
      if (!hint) { hint = document.createElement('div'); hint.className = 'drag-hint12'; hint.setAttribute('role', 'status'); document.body.append(hint); }
      const at = document.elementFromPoint(e.clientX, e.clientY);
      const onTable = !!at && !at.closest('.handrow') && !!at.closest('.table');
      hint.textContent = onTable ? 'Let go to play it here.' : 'Drop it on the table to play it. Let go anywhere else to put it back.';
      hint.hidden = false;
    }, true);
    document.addEventListener('pointerup', () => { if (hint) hint.hidden = true; }, true);
    document.addEventListener('pointerup', e => {
      const d = play; play = null;
      if (!d || !this.pending || Math.hypot(e.clientX - d.x, e.clientY - d.y) < 40) return;
      const at = document.elementFromPoint(e.clientX, e.clientY);
      if (!at || at.closest('.handrow') || !at.closest('.table')) return;
      const on = /** @type {HTMLElement | null} */ (at.closest('.card[data-iid]'));
      this.dropTarget = on && !on.closest('.handrow') ? +(on.dataset.iid ?? -1) : null;
      const o = this.pending.objs.get(d.iid);
      if (o) { e.preventDefault(); e.stopPropagation(); this.dragEnd = Date.now() + 350; this.finish({ obj: o }); }
    }, true);
    // Drag to attack (item 117): drop one of the highlighted creatures on an opponent's board while declaring
    // attackers. It's answered as the same two clicks (the creature, then "Attack <player>"), so replays don't change.
    let drag = null;
    document.addEventListener('pointerdown', e => {
      const card = /** @type {HTMLElement | null} */ (/** @type {any} */ (e.target).closest?.('[data-iid]'));
      drag = this.pending && card && this.pending.objs.has(+card.dataset.iid) && /Declare attackers/.test(this.text.textContent) ? { iid: +card.dataset.iid, x: e.clientX, y: e.clientY } : null;
    }, true);
    document.addEventListener('pointerup', e => {
      const d = drag; drag = null;
      if (!d || !this.pending || Math.hypot(e.clientX - d.x, e.clientY - d.y) < 30) return;
      const board = /** @type {HTMLElement | null} */ (document.elementFromPoint(e.clientX, e.clientY)?.closest('.board[data-player]'));
      if (!board) return;
      const target = +board.dataset.player;
      // (the attack planner: the creature, or the whole selection it belongs to, is sent to that player in the plan)
      if (this.pending.onDrop) { this.pending.onDrop(d.iid, target); return; }
      this.autoNext = { button: target };
      // (if the creature was already selected, the click would unselect it: answer the attack straight away instead)
      const hasAttack = this.pending.buttons.some(b => b.value === target);
      if (hasAttack && this.view?.cards.get(d.iid)?.classList.contains('chosen')) { this.autoNext = null; this.finish({ button: target }); }
      else this.finish({ obj: this.pending.objs.get(d.iid) });
    }, true);
  }
  // record: every answer given in this game, in order. When a game is rebuilt (replay, rewind, undo)
  // the recorded answers are replayed until they run out, then you're asked live again.
  attach(game, view, record = []) { this.cancel(); document.querySelectorAll('.loop-run').forEach(el => el.remove()); this.game = game; this.view = view; this.record = record; this.pos = 0; this.autoAnswers = new Map(); this.learnAuto = null; }
  // This bar can show panels (the attack planner, the loop runner) whose answer is one recorded value: { d: data }
  get panels() { return true; }
  // (1.65.0) A recorded panel answer updated after the fact: a loop stopped by hand records where it stopped, so a
  // replay stops there too. Only while that game is the one on the table.
  amend(game, i, patch) {
    if (game !== this.game || !this.record[i]?.d) return;
    Object.assign(this.record[i].d, patch);
    this.onAmend?.();
  }
  // Auto-answers (item 118): a yes/no-style question answered "always" is answered the same way for the rest of the
  // game. The answers are still recorded one by one, so replays and undo don't change.
  autoKey(text, buttons, objs) {
    if (objs.length || buttons.length < 2 || buttons.length > 6) return null;
    const plain = text.replace(/<[^>]+>/g, '').replace(/\d+/g, '#').trim();
    if (/main phase|Declare attackers|being attacked|Respond|which face|how do you want|choose X|Mulligan|keep this hand|Opening hand|Keep it?/i.test(plain)) return null;
    return plain;
  }
  get replaying() { return this.pos < this.record.length; }
  // The seat this bar is asking for: the hotseat seat when several people share it, otherwise the one seat that uses it
  askerIdx() { return this.seat ?? this.game?.players.findIndex(p => p.agent.ui === this) ?? -1; }
  // (Phase 2J) Concede (104.3a). With a question open for that seat it is answered by conceding; otherwise it takes
  // effect at that seat's next decision. Either way it is recorded in place of an answer, so replays concede at the
  // same moment.
  concede(seat = this.askerIdx()) {
    const p = this.game?.players[seat];
    if (!p || p.lost || p.conceded || this.game.over || this.replaying) return false;
    if (this.pending && this.askerIdx() === seat) this.finish({ concede: true });
    else this.wantConcede = seat;
    return true;
  }
  // Show a question; resolves with {button}, {obj} or {player}
  // panel(host, answer): draws extra controls into the bar; answer(data) answers with one recorded value. It may return
  // { onObj(o), onDrop(iid, seat), key(e) } to take clicks on the offered cards, drags onto a board and keys.
  ask(text, { buttons = [], objs = [], players = [], panel = null } = {}) {
    this.cancel();
    const objMap = new Map(objs.map(o => [o.iid, o]));
    // (a seat that has conceded is asked nothing more: its remaining choices get the default answer)
    const meIdx = this.askerIdx(), me = this.game?.players?.[meIdx];
    if (me?.conceded) return Promise.resolve(defaultPick(buttons));
    const conceding = () => { this.game.concede(me); return defaultPick(buttons); };
    if (this.replaying) {
      const a = this.record[this.pos++];
      if (a.c != null) return Promise.resolve(conceding());
      if (a.d != null) return Promise.resolve({ data: a.d, rec: this.pos - 1 });
      const v = a.o != null ? { obj: objMap.get(a.o) || this.game.objects.get(a.o) } : a.pl != null ? { player: a.pl } : { button: buttons[a.b]?.value ?? 'cancel' };
      return Promise.resolve(v);
    }
    // Live from here on: anything recorded after this point no longer applies
    this.record.length = this.pos;
    if (this.game?.clock.untilLive) { this.game.clock.untilLive = false; this.game.clock.setPaused?.(false); }
    const recConcede = () => { this.wantConcede = null; this.record.push({ c: meIdx }); this.pos++; this.onRecord?.('h', this.record.length - 1); return conceding(); };
    if (me && this.wantConcede === meIdx) return Promise.resolve(recConcede());
    const key = this.autoKey(text, buttons, objs);
    return new Promise(resolve => {
      const rec = v => {
        if (v.concede) { resolve(recConcede()); return; }
        this.record.push(v.data != null ? { d: v.data } : v.obj ? { o: v.obj.iid } : v.player != null ? { pl: v.player } : { b: buttons.findIndex(b => b.value === v.button) });
        this.pos++;
        if (v.data != null) v.rec = this.record.length - 1;
        // (a loop running with "answer the same way each time": a yes/no question answered once is answered so for the
        // rest of the loop; every answer is still recorded)
        if (this.learnAuto && key && v.button !== undefined) { const b = buttons.find(x => x.value === v.button); if (b && !this.autoAnswers.has(key)) { this.autoAnswers.set(key, b.label); this.learnAuto.add(key); } }
        this.onRecord?.('h', this.record.length - 1);
        resolve(v);
      };
      // (choosing: a question that asks for particular cards or players, such as a target, rather than a turn's open
      // prompt where every playable card is highlighted; only then is the rest of the table dimmed)
      const choosing = (objs.length + players.length) > 0 && !/main phase|Declare attackers|blockers|respond|priority|you may (cast|play|activate)/i.test(String(text).replace(/<[^>]+>/g, ''));
      this.pending = { resolve: rec, buttons, objs: objMap, players: new Set(players), choosing, onObj: null, onDrop: null, panelKey: null };
      this.waiting = true;
      // (the second half of a drag-to-attack: answer at once if this question offers that attack)
      const auto = this.autoNext;
      this.autoNext = null;
      // (item 2188) a card dropped on a permanent: that permanent answers the next question that offers it
      const dropped = this.dropTarget;
      this.dropTarget = null;
      if (dropped != null && objMap.has(dropped) && /target|choose/i.test(String(text))) setTimeout(() => { if (this.pending?.objs === objMap) this.finish({ obj: objMap.get(dropped) }); }, 0);
      if (auto && buttons.some(b => b.value === auto.button)) { setTimeout(() => this.finish(auto), 0); }
      const always = key && this.autoAnswers?.get(key);
      const preset = always && buttons.find(b => b.label === always);
      if (preset) setTimeout(() => this.finish({ button: preset.value }), 0);
      this.text.innerHTML = text;
      this.buttons.innerHTML = '';
      // A long list (searching a library) gets a filter box and scrolls
      this.buttons.classList.toggle('many', buttons.length > 12);
      if (buttons.length > 12) {
        const f = document.createElement('input');
        f.className = 'input ab-filter';
        f.placeholder = 'Filter…';
        f.addEventListener('input', () => { const q = f.value.toLowerCase(); for (const el of this.buttons.querySelectorAll('button')) el.hidden = !!q && !el.textContent.toLowerCase().includes(q) && !el.classList.contains('keep'); });
        f.addEventListener('keydown', e => e.stopPropagation());
        this.buttons.append(f);
        setTimeout(() => f.focus(), 0);
      }
      this.panelHost?.remove();
      this.panelHost = null;
      if (panel) {
        const host = document.createElement('div');
        host.className = 'ab-panel';
        this.buttons.before(host);
        this.panelHost = host;
        const pend = this.pending;
        const api = panel(host, data => { if (this.pending === pend) this.finish({ data }); }) || {};
        Object.assign(pend, { onObj: api.onObj || null, onDrop: api.onDrop || null, panelKey: api.key || null });
      }
      for (const b of buttons) {
        const el = document.createElement('button');
        el.className = `btn ${b.primary ? 'primary' : ''} ${b.keep ? 'keep' : ''}`;
        // (kept for the recorded answers' numbering, but the panel above answers instead)
        if (b.hidden) el.hidden = true;
        el.textContent = b.label;
        // (keyboard shortcuts read these, so they still work when the labels are translated)
        if (/AI/.test(b.label)) el.dataset.ai = '1';
        if (/^(Cancel|Pass|No )/.test(b.label)) el.dataset.esc = '1';
        if (b.iid) el.dataset.iid = b.iid;
        el.addEventListener('click', () => {
          if (key && /** @type {HTMLInputElement | null} */ (this.buttons.querySelector('.ab-always input'))?.checked) this.autoAnswers.set(key, b.label);
          this.finish({ button: b.value });
        });
        this.buttons.append(el);
      }
      if (key) {
        const lab = document.createElement('label');
        lab.className = 'ab-always';
        lab.title = 'Answer this question the same way for the rest of this game';
        lab.innerHTML = '<input type="checkbox"> Always';
        this.buttons.append(lab);
      }
      if (this.autoAnswers?.size) {
        const chip = document.createElement('button');
        chip.className = 'btn ab-autos keep';
        chip.textContent = `Auto answers: ${this.autoAnswers.size} ✕`;
        chip.title = [...this.autoAnswers].map(([q, a]) => `${q.slice(0, 60)} → ${a}`).join('\n') + '\n(click to stop answering these automatically)';
        chip.addEventListener('click', e => { e.stopPropagation(); this.autoAnswers.clear(); chip.remove(); });
        this.buttons.append(chip);
      }
      this.bar.hidden = false;
      this.highlight(true);
      yourMove();
    });
  }
  highlight(on) {
    if (!this.pending || !this.view) return;
    this.view.render();
    // (keyboard and screen readers, item 126: the cards you can pick are focusable buttons with their names)
    for (const [iid, o] of this.pending.objs) {
      const el = this.view.cards.get(iid);
      if (!el) continue;
      el.classList.toggle('pickable', on);
      if (on) { el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', `${o.card.name}${o.zone === 'hand' ? ', in your hand' : o.zone === 'battlefield' ? (o.tapped ? ', tapped' : '') : `, in ${o.zone}`}`); }
      else { el.removeAttribute('tabindex'); el.removeAttribute('role'); }
    }
    for (const b of this.view.boards) b.el.classList.toggle('pickable', on && this.pending.players.has(b.p.idx));
    // (1.55.0) While a question offers cards or players to click, everything it doesn't offer is dimmed and marked (the
    // stylesheet), so the choices stand out by more than their glow. Only the offered ones answer a click.
    if (typeof document !== 'undefined') document.body.classList.toggle('choosing', on && !!this.pending.choosing);
    // (Round 12, item 2190) the cards and boards you may pick glow in your seat's color
    const me = this.game?.players?.[this.askerIdx()];
    if (typeof document !== 'undefined') { if (on && me?.color) document.body.style.setProperty('--actor', me.color); else document.body.style.removeProperty('--actor'); }
  }
  finish(value) {
    const p = this.pending;
    if (!p) return;
    this.panelHost?.remove();
    this.panelHost = null;
    this.highlight(false);
    this.pending = null;
    this.waiting = false;
    this.bar.hidden = true;
    yourMove();
    p.resolve?.(value);
  }
  // A cancelled question (the game was rebuilt) isn't recorded
  cancel() {
    const p = this.pending;
    if (!p) return;
    this.panelHost?.remove();
    this.panelHost = null;
    this.highlight(false);
    this.pending = null;
    this.waiting = false;
    this.bar.hidden = true;
    yourMove();
    p.resolve = null;
  }
  // Keyboard: Space/Enter = main button, Esc = cancel, 1–9 = nth button, A = let the AI decide
  key(e) {
    if (!this.pending) return false;
    // (a focused card you can pick: Enter or Space picks it; Tab moves between them)
    const f = /** @type {HTMLElement | null} */ (document.activeElement);
    if ((e.key === 'Enter' || e.key === ' ') && f?.classList?.contains('pickable') && f.dataset.iid) { e.preventDefault(); f.click(); return true; }
    // (a panel's own keys first; a key typed into one of its fields is the field's)
    if (/** @type {any} */ (f)?.closest?.('.ab-panel') && /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(f?.tagName || '')) return false;
    if (this.pending.panelKey?.(e)) { e.preventDefault(); return true; }
    const btns = [...this.buttons.children].filter(x => !(/** @type {HTMLElement} */ (x).hidden));
    let b = null;
    if (e.key === ' ' || e.key === 'Enter') b = btns.find(x => x.classList.contains('primary')) || btns[0];
    else if (e.key === 'Escape') b = btns.find(x => x.dataset.esc);
    else if (/^[1-9]$/.test(e.key)) b = btns[+e.key - 1];
    else if (e.key.toLowerCase() === 'a') b = btns.find(x => x.dataset.ai);
    if (!b) return false;
    e.preventDefault();
    b.click();
    return true;
  }
}

// Hotseat: several people share this PC, each playing a seat through the same action bar. Before a
// different seat's decision, the table hides every hand and asks to pass the device; then only that
// seat's hand is shown. (Replays and rewinds skip the cover, because recorded answers need no one.)
export class SeatUI {
  constructor(ui, seat, names) { this.ui = ui; this.seat = seat; this.names = names; }
  get waiting() { return this.ui.waiting && this.ui.seat === this.seat; }
  get replaying() { return this.ui.replaying; }
  get view() { return this.ui.view; }
  get game() { return this.ui.game; }
  key(e) { return this.ui.key(e); }
  get panels() { return true; }
  amend(game, i, patch) { return this.ui.amend(game, i, patch); }
  get learnAuto() { return this.ui.learnAuto; }
  set learnAuto(v) { this.ui.learnAuto = v; }
  get autoAnswers() { return this.ui.autoAnswers; }
  async ask(text, opts) {
    const ui = this.ui;
    // (a seat that has conceded: no "pass the device" for the choices it has left)
    if (ui.game?.players[this.seat]?.conceded) return defaultPick(opts?.buttons);
    if (!ui.replaying && ui.seat !== this.seat) {
      if (ui.view) { ui.view.humanIdx = -1; ui.view.render(); }
      await passDevice(this.names[this.seat]);
    }
    ui.seat = this.seat;
    if (ui.view && ui.view.humanIdx !== this.seat) { ui.view.humanIdx = this.seat; ui.view.render(); }
    return ui.ask(`<b>${esc(this.names[this.seat])}:</b> ${text}`, opts);
  }
}
function passDevice(name) {
  const m = document.getElementById('passModal');
  if (!m) return Promise.resolve();
  document.getElementById('passName').textContent = name;
  m.hidden = false;
  return new Promise(res => {
    const btn = document.getElementById('btnPassReady');
    const go = () => { btn.removeEventListener('click', go); m.hidden = true; res(); };
    btn.addEventListener('click', go);
    btn.focus();
  });
}

export class HumanAgent extends Agent {
  // opts.stops: steps to stop at ({ myUpkeep, myDraw, myCombat, myEnd, oppUpkeep, oppDraw, oppCombat, oppEnd });
  // opts.full: Full control (stop at every priority point, even with nothing to play);
  // opts.orderTriggers: ask the order of several of your triggers at once (default on)
  constructor(style, ui, opts = {}) {
    super(style); this.human = true; this.ui = ui;
    this.stops = opts.stops || {}; this.full = !!opts.full; /** (item 2179) */ this.hold = !!opts.hold; this.orderTriggersOn = opts.orderTriggers !== false;
    // Main-phase actions, for spotting a loop you've played twice (the loop shortcut)
    this.acts = [];
    // Coach hints in the main phase (item 168; set by the page)
    this.coach = false;
  }

  // (rules 73, 722) this person plays another seat's turn (Emrakul, Mindslaver): the same bar, with that seat's hand shown.
  // Null when it can't be shown: a friend's page only ever gets its own hand, so there the AI plays the turn
  asSeat73(g, q) {
    const bar = this.ui instanceof SeatUI ? this.ui.ui : this.ui; if (!(typeof HumanUI !== 'undefined' && bar instanceof HumanUI) && !bar?.seat73) return null;
    const a = Object.create(this), home = bar.seat, back = bar.view?.humanIdx; a.coach = false; a.acts = []; a.stops = {}; a.full = false;
    a.ui = Object.create(bar, { ask: { value: async (/** @type {string} */ text, /** @type {any} */ opts) => {
      bar.seat = q.idx; if (bar.view && bar.view.humanIdx !== q.idx) { bar.view.humanIdx = q.idx; bar.view.render(); }
      try { return await bar.ask(`<b>${esc(q.name)} (you control this turn):</b> ${text}`, opts); } finally { bar.seat = home; if (bar.view && back != null) bar.view.humanIdx = back; }
    } }, pending: { get: () => bar.pending, set: v => { bar.pending = v; } }, learnAuto: { get: () => bar.learnAuto, set: v => { bar.learnAuto = v; } } });
    a.endSeat73 = () => { if (bar.view && back != null) { bar.view.humanIdx = back; bar.view.render(); } };
    return a;
  }

  // Coach (item 168): what a plain AI of the same style would do here, and why. It runs on a random stream of its
  // own, so asking never changes the game (or a replay of it).
  coachNote(g, p, phase, canLand) {
    const rand = g.rand;
    g.rand = makeRng(((g.turn + 1) * 7919 + g.steps) >>> 0);
    try {
      const ai = new Agent(this.style);
      const pick = /** @type {any} */ (ai.bestPlay(g, p, phase));
      // ("casts X" → "would cast X")
      const what = pick?.why ? pick.why.replace(/^goes\b/, 'go').replace(/^(\w+?)s\b/, '$1') : pick ? 'go for its combo' : canLand ? 'play a land and pass' : 'pass';
      return `<br><span class="coach-tip">💡 Coach: the AI would ${esc(what)}.</span>`;
    } catch { return ''; } finally { g.rand = rand; }
  }

  // Walking Ballista and friends: remove +1/+1 counters to deal 1 damage each (any target, one at a time)
  pingers(g, p) { return p.battlefield.filter(o => o.fx.pingCounters && o.counters > 0); }
  async usePing(g, p, o) {
    for (let k = 0; k < 99 && o.counters > 0 && o.zone === 'battlefield' && !g.over; k++) {
      const t = await this.pickTarget(g, p, { k: 'damage', n: 1, to: 'any target' }, o);
      if (!t || t === 'cancel') return;
      await g.ping(p, o, [t]);
      await g.sba();
      if (!(o.counters > 0) || o.zone !== 'battlefield') return;
      const again = await this.ui.ask(`<b>${esc(o.card.name)}</b> has ${o.counters} counter${o.counters === 1 ? '' : 's'} left. Ping again?`, { buttons: [{ label: 'Ping again', value: true, primary: true }, { label: 'Done', value: false }] });
      if (again.button !== true) return;
    }
  }
  // (an object with both: its ability, or a ping?)
  async pingOrAbility(g, p, o) {
    const r = await this.ui.ask(`<b>${esc(o.card.name)}</b>: remove a counter to deal 1 damage, or use its other ability?`, { buttons: [{ label: 'Remove a counter: 1 damage', value: 'ping', primary: true }, { label: 'Other ability', value: 'ab' }, { label: 'Cancel', value: 'cancel' }] });
    return r.button;
  }

  // Rings of Brighthearth: copy this ability for {2}?
  async wantsAbilityCopy(g, p, o, ab) {
    const r = await this.ui.ask(`<b>Rings of Brighthearth:</b> pay {2} to copy ${esc(o.card.name)}'s ability (${esc((ab.text || '').slice(0, 60))})?`, { buttons: [{ label: 'Copy it ({2})', value: true, primary: true }, { label: 'No', value: false }] });
    return r.button === true;
  }

  // Your attacker is blocked by several creatures (or has trample): divide its damage
  async assignCombatDamage(g, p, a, blockers, dmg, tr, dt) {
    const plan = new Map(blockers.map(b => [b, 0]));
    let left = dmg;
    while (left > 0) {
      const allLethal = blockers.every(b => plan.get(b) >= g.lethalFor(b, dt));
      const r = await this.ui.ask(`<b>${esc(a.card.name)}</b> has <b>${left}</b> of ${dmg} damage left to assign. Click a blocker${tr ? (allLethal ? ', or send the rest to the player (trample)' : ' (trample: every blocker needs lethal damage before the player gets any)') : ''}. ${blockers.map(b => `${esc(b.card.name)}: ${plan.get(b)} (lethal ${g.lethalFor(b, dt)})`).join(' · ')}`, {
        objs: blockers,
        buttons: [...(tr && allLethal ? [{ label: `Rest to the player (${left})`, value: 'player', primary: true }] : []), { label: 'Assign it for me', value: 'ai' }],
      });
      if (r.button === 'player') return [...blockers.map(b => ({ obj: b, n: plan.get(b) })), { player: true, n: left }];
      if (r.button === 'ai' || !r.obj) return super.assignCombatDamage(g, p, a, blockers, dmg, tr, dt);
      const b = r.obj, need = Math.max(0, g.lethalFor(b, dt) - plan.get(b));
      const amts = [...new Set([need, 1, 2, 3, left].filter(n => n >= 1 && n <= left))].sort((x, y) => x - y);
      const c = await this.ui.ask(`How much damage to <b>${esc(b.card.name)}</b>?`, { buttons: [...amts.map(n => ({ label: n === need ? `${n} (lethal)` : n === left ? `${n} (all)` : `${n}`, value: n, primary: n === need })), { label: 'Back', value: 0 }] });
      if (typeof c.button === 'number' && c.button > 0) { plan.set(b, plan.get(b) + c.button); left -= c.button; }
    }
    return blockers.map(b => ({ obj: b, n: plan.get(b) }));
  }
  // (rules 36, 702.22c) Banding: put attacking creatures in bands, one creature at a time
  async bandAttackers36(g, p, atk) {
    const bands = [];
    let cur = [];
    const inBand = o => cur.includes(o) || bands.some(b => b.includes(o));
    for (;;) {
      const free = atk.filter(o => !inBand(o) && (cur.length ? validBand36(g, [...cur, o]) : atk.some(x => x !== o && !inBand(x) && validBand36(g, [o, x]))));
      const ok = validBand36(g, cur);
      if (!free.length && !cur.length) break;
      const r = await this.ui.ask(`<b>Banding</b>: ${cur.length ? `band so far: ${cur.map(o => esc(o.card.name)).join(', ')}. Click another attacker${ok ? ', or make the band' : ''}.` : 'click attacking creatures to put them in a band. A creature blocking one of them blocks the whole band, and you divide its damage among the band.'}`, {
        objs: free,
        buttons: [...(ok ? [{ label: 'Make this band', value: 'band', primary: true }] : []), ...(cur.length ? [{ label: 'Start over', value: 'reset' }] : []),
          { label: bands.length ? 'Done' : 'No bands', value: 'done' }, { label: 'Let the AI choose', value: 'ai' }],
      });
      if (r.button === 'ai') return aiBands36(g, p, atk);
      if (r.obj && free.includes(r.obj)) { cur.push(r.obj); continue; }
      if (r.button === 'band' && ok) { bands.push(cur); cur = []; continue; }
      if (r.button === 'reset') { cur = []; continue; }
      if (ok) bands.push(cur);
      break;
    }
    return bands;
  }
  // (rules 39) gift: promise it to an opponent (who gets the gift) for the spell's bonus, or not
  async chooseGift39Async(g, p, o) {
    const r = await this.ui.ask(`<b>${esc(o.card.name)}</b>: promise the gift (${esc(o.fx.gift)})? The opponent you choose gets it, and the spell does its "if the gift was promised" part.`, {
      buttons: [...g.opponents(p).map(q => ({ label: `Promise to ${q.name}`, value: q.idx })), { label: 'No gift', value: 'none', primary: true }],
    });
    return typeof r.button === 'number' ? r.button : null;
  }
  // (rules 43, 702.194) teamwork: tap these creatures for the spell's extra effect?
  async teamwork43Async(g, p, o, crew) {
    const r = await this.ui.ask(`<b>${esc(o.card.name)}</b>: use teamwork ${o.fx.teamwork43}? Tap ${crew.map(x => esc(x.card.name)).join(', ')}.`, {
      buttons: [{ label: 'Use teamwork', value: true }, { label: 'No', value: false, primary: true }],
    });
    return r.button === true;
  }
  // ---- rules 42: keyword actions
  // (701.4) behold: which card to reveal from your hand or permanent to choose (or none: pay instead, or go without)
  async chooseBehold42Async(g, p, o, cands) {
    const b = o.fx.behold42;
    const r = await this.ui.ask(`<b>${esc(o.card.name)}</b>: behold ${/^[aeiou]/i.test(b.what) ? 'an' : 'a'} ${esc(b.what)}? Reveal one from your hand or choose one you control.`, {
      buttons: [...cands.map(x => ({ label: `${x.card.name} (${x.zone === 'hand' ? 'reveal from hand' : 'on the battlefield'})`, value: x, iid: x.iid })), { label: b.orPay ? `Pay ${b.orPay} instead` : "Don't behold", value: 'none', primary: !cands.length }],
    });
    return r.button && typeof r.button === 'object' ? r.button : null;
  }
  // (701.29) fateseal: top or bottom for each card seen (the ones left on top keep their order)
  async fateseal42Async(g, p, q, seen, src) {
    const down = [];
    for (const o of seen) {
      const r = await this.ui.ask(`<b>${esc(src.card.name)}</b>: fateseal. ${esc(q.name)}'s library: <b>${esc(o.card.name)}</b>. Leave it on top or put it on the bottom?`, {
        buttons: [{ label: 'Bottom', value: 'bottom' }, { label: 'Top', value: 'top', primary: true }], iid: o.iid,
      });
      if (r.button === 'bottom') down.push(o);
    }
    return down;
  }
  // (701.56) time travel: add or remove a time counter on each, or leave it
  async timeTravel42Async(g, p, objs, src) {
    const m = new Map();
    for (const o of objs) {
      const n = o.zone === 'battlefield' && o.impending > 0 ? o.impending : o.timeCounters;
      const r = await this.ui.ask(`<b>${esc(src.card.name)}</b>: time travel. <b>${esc(o.card.name)}</b> ${o.zone === 'exile' ? '(suspended) ' : ''}has ${n} time counter${n === 1 ? '' : 's'}.`, {
        buttons: [{ label: 'Remove one', value: -1 }, { label: 'Add one', value: 1 }, { label: 'Leave it', value: 0, primary: true }],
      });
      m.set(o, typeof r.button === 'number' ? r.button : 0);
    }
    return m;
  }
  // (701.55) facing a villainous choice: which option happens
  async villain42Async(g, q, p, src, e) {
    const r = await this.ui.ask(`<b>${esc(src.card.name)}</b> (${esc(p.name)}): you face a villainous choice.`, {
      buttons: [{ label: e.texts[0], value: 0, primary: true }, { label: e.texts[1], value: 1 }],
    });
    return r.button === 1 ? 1 : 0;
  }
  // (rules 38) splice onto Arcane: which cards from your hand to splice onto this spell (each pays its splice cost)
  async chooseSplice38Async(g, p, o, cands) {
    const picks = [];
    for (;;) {
      const left = cands.filter(s => !picks.includes(s));
      if (!left.length) break;
      const r = await this.ui.ask(`<b>${esc(o.card.name)}</b>: splice cards from your hand onto it? Each stays in your hand; you pay its splice cost and the spell also does what it says.${picks.length ? ` (so far: ${picks.map(s => esc(s.card.name)).join(', ')})` : ''}`, {
        buttons: [...left.map(s => ({ label: `${s.card.name} (${s.fx.splice38.cost})`, value: s, iid: s.iid })), { label: picks.length ? 'Done' : 'No splice', value: 'done', primary: true }],
      });
      if (!r.button || typeof r.button !== 'object') break;
      picks.push(r.button);
    }
    return picks;
  }
  // (rules 37) unleash: a +1/+1 counter (it can't block while it has one)?
  async unleash37Async(g, p, o) {
    const r = await this.ui.ask(`<b>${esc(o.card.name)}</b>: unleash it? It enters with a +1/+1 counter, but can't block while it has one.`, { buttons: [{ label: 'Unleash', value: true, primary: true }, { label: 'No', value: false }] });
    return r.button === true;
  }
  // (rules 66) the legend rule: which one stays?
  async legendKeepAsync66(g, p, group) {
    const say = (/** @type {any} */ o, /** @type {number} */ i) => [o.token ? 'token' : null, o.isCommander ? 'your commander' : null, o.counters ? `${o.counters} +1/+1 counter${o.counters === 1 ? '' : 's'}` : null, o.loyalty ? `loyalty ${o.loyalty}` : null, o.tapped ? 'tapped' : null, g.attachments(o).length ? `with ${g.attachments(o).map((/** @type {any} */ a) => a.card.name).join(', ')}` : null].filter(Boolean).join(', ') || (i ? 'the newer one' : 'the older one');
    const r = await this.ui.ask(`You control ${group.length} copies of the legendary <b>${esc(group[0].card.name)}</b>. Choose the one to keep: the rest go to the graveyard (legend rule).`, { buttons: group.map((o, i) => ({ label: `Keep ${i + 1}: ${say(o, i)}`, value: i, primary: i === group.length - 1 })) });
    return group[typeof r.button === 'number' ? r.button : group.length - 1] || group[group.length - 1];
  }
  // (rules 66) the God-Eternals
  async eternalAsync66(g, p, o) {
    const r = await this.ui.ask(`<b>${esc(o.card.name)}</b> went to the ${o.zone}. Put it into its owner's library third from the top?`, { buttons: [{ label: 'Third from the top', value: true, primary: true }, { label: `Leave it in the ${o.zone}`, value: false }] });
    return r.button !== false;
  }
  // (rules 61) riot (Rhythm of the Wild): a +1/+1 counter, or haste?
  async riot61Async(g, p, o) {
    const r = await this.ui.ask(`<b>${esc(o.card.name)}</b> has riot: it enters with a +1/+1 counter, or it gains haste.`, { buttons: [{ label: '+1/+1 counter', value: 'counter', primary: true }, { label: 'Haste', value: 'haste' }] });
    return r.button === 'haste' ? 'haste' : 'counter';
  }
  // (rules 37) graft: move a +1/+1 counter onto the creature that entered?
  async graftMove37Async(g, p, s, to) {
    const r = await this.ui.ask(`<b>${esc(s.card.name)}</b> (graft): move a +1/+1 counter onto <b>${esc(to.card.name)}</b>?`, { buttons: [{ label: 'Move it', value: true, primary: true }, { label: 'No', value: false }] });
    return r.button === true;
  }
  // (rules 36, 702.22j/k) Banding: you divide another creature's combat damage among your creatures, as you choose
  async divideBandDamage36(g, p, src, victims, dmg, dt) {
    const plan = new Map(victims.map(v => [v, 0]));
    let left = dmg;
    while (left > 0) {
      const r = await this.ui.ask(`<b>Banding</b>: you divide <b>${esc(src.card.name)}</b>'s ${dmg} combat damage among your creatures as you choose (<b>${left}</b> left). Click one. ${victims.map(v => `${esc(v.card.name)}: ${plan.get(v)} (lethal ${g.lethalFor(v, dt)})`).join(' · ')}`, {
        objs: victims, buttons: [{ label: 'Divide it for me', value: 'ai' }],
      });
      if (r.button === 'ai' || !r.obj || !plan.has(r.obj)) return super.divideBandDamage36(g, p, src, victims, dmg, dt);
      const v = r.obj, safe = Math.max(0, g.lethalFor(v, dt) - 1 - plan.get(v));
      const amts = [...new Set([safe, 1, 2, 3, left].filter(n => n >= 1 && n <= left))].sort((x, y) => x - y);
      const c = await this.ui.ask(`How much damage to <b>${esc(v.card.name)}</b>?`, { buttons: [...amts.map(n => ({ label: n === safe ? `${n} (it survives)` : n === left ? `${n} (all)` : `${n}`, value: n, primary: n === left })), { label: 'Back', value: 0 }] });
      if (typeof c.button === 'number' && c.button > 0) { plan.set(v, plan.get(v) + c.button); left -= c.button; }
    }
    return victims.map(v => ({ obj: v, n: plan.get(v) }));
  }
  // "Damage divided as you choose among …": pick targets and amounts
  async divideDamageAsync(g, p, src, e, n, tgt) {
    const plan = [];
    let left = n;
    const creatures = () => g.players.flatMap(q => q.battlefield.filter(o => o.fx.type.creature && g.canTarget(p, o)));
    const key = x => (x.obj ? `o${x.obj.iid}` : `p${x.player}`);
    while (left > 0) {
      const r = await this.ui.ask(`<b>${esc(src.card.name)}</b>: ${left} of ${n} damage left to divide${plan.length ? ` (so far: ${plan.map(x => `${x.n} to ${esc(x.obj ? x.obj.card.name : g.players[x.player].name)}`).join(', ')})` : ''}. Click a creature${e.to === 'any target' ? ' or choose a player' : ''}.`, {
        objs: creatures(),
        buttons: [...(e.to === 'any target' ? g.alive().map(q => ({ label: q.name, value: { player: q.idx } })) : []), { label: 'Divide it for me', value: 'ai' }],
      });
      if (r.button === 'ai') return super.divideDamage(g, p, src, e, n, tgt);
      const pick = r.obj ? { obj: r.obj } : r.button?.player != null ? { player: r.button.player } : null;
      if (!pick) continue;
      const have = plan.find(x => key(x) === key(pick));
      if (!have && plan.length >= e.divided) continue;
      const need = pick.obj ? Math.max(1, g.toughness(pick.obj) - pick.obj.damage) : left;
      const amts = [...new Set([1, 2, 3, need, left].filter(k => k >= 1 && k <= left))].sort((a, b) => a - b);
      const c = await this.ui.ask(`How much to <b>${esc(pick.obj ? pick.obj.card.name : g.players[pick.player].name)}</b>?`, { buttons: [...amts.map(k => ({ label: `${k}${pick.obj && k === need ? ' (lethal)' : k === left ? ' (all)' : ''}`, value: k, primary: k === need })), { label: 'Back', value: 0 }] });
      if (typeof c.button !== 'number' || c.button <= 0) continue;
      if (have) have.n += c.button; else plan.push({ ...pick, n: c.button });
      left -= c.button;
    }
    return plan;
  }
  // Venture into the dungeon: which dungeon, then which room below
  async chooseDungeonAsync(g, p, names) {
    const r = await this.ui.ask('<b>Venture into the dungeon:</b> choose a dungeon', { buttons: names.map((n, i) => ({ label: n, value: n, primary: i === 0 })) });
    return names.includes(r.button) ? r.button : names[0];
  }
  async chooseRoomAsync(g, p, d, rooms) {
    const r = await this.ui.ask(`<b>${esc(d)}:</b> venture into which room?`, { buttons: rooms.map((n, i) => ({ label: `${n}: ${DUNGEONS[d].rooms[n].text}`, value: n, primary: i === 0 })) });
    return rooms.includes(r.button) ? r.button : rooms[0];
  }
  // Your commander went to your graveyard or exile: move it to the command zone? (903.9a)
  async commanderToCommandZoneAsync(g, p, o, zone) {
    const r = await this.ui.ask(`<b>${esc(o.card.name)}</b> went to your ${zone}. Move it to the command zone?`, { buttons: [{ label: 'Command zone', value: true, primary: true }, { label: `Leave it in the ${zone}`, value: false }] });
    return r.button !== false;
  }
  // Madness: cast the card you just discarded for its madness cost?
  async wantsMadnessAsync(g, p, o) {
    const r = await this.ui.ask(`<b>${esc(o.card.name)}</b> was discarded: cast it for its madness cost ${esc(o.fx.madness)}?`, { buttons: [{ label: `Cast it (${o.fx.madness})`, value: true, primary: true }, { label: 'No', value: false }] });
    return r.button === true;
  }
  // X for a spell you cast: up to what the mana allows
  async chooseSpellXAsync(g, p, o, max) {
    const vals = max <= 12 ? Array.from({ length: max }, (_, i) => i + 1) : [...new Set([1, 2, 3, 4, 5, 6, 8, 10, Math.floor(max / 2), max - 1, max])].filter(v => v >= 1 && v <= max).sort((a, b) => a - b);
    // (rules 66: every number up to 20, not only the likely ones)
    if (g.rules >= 66 && max > 12) vals.splice(0, vals.length, ...Array.from({ length: Math.min(20, max) }, (_, i) => i + 1), ...[...new Set([25, 30, 40, 50, max - 1, max])].filter(v => v > 20 && v <= max).sort((a, b) => a - b));
    const ai = super.chooseSpellX(g, p, o, max);
    const r = await this.ui.ask(`<b>${esc(o.card.name)}</b>: choose X (you can pay up to ${max})`, { buttons: [...vals.map(v => ({ label: `X = ${v}`, value: v, primary: v === ai })), { label: 'X = 0', value: 0 }] });
    return typeof r.button === 'number' ? r.button : ai;
  }
  // {X} in an ability's cost: how much X to pay (up to what the mana allows)
  async chooseAbilityXAsync(g, p, o, ab, max) {
    if (max <= 0) return 0;
    const vals = max <= 12 ? Array.from({ length: max }, (_, i) => i + 1) : [...new Set([1, 2, 3, 4, 5, 6, 8, 10, Math.floor(max / 2), max - 1, max])].filter(v => v >= 1 && v <= max).sort((a, b) => a - b);
    const ai = super.chooseAbilityX(g, p, o, ab, max);
    const r = await this.ui.ask(`<b>${esc(o.card.name)}</b>: choose X for ${esc((ab.text || 'its ability').slice(0, 70))} (you can pay up to ${max})`, {
      buttons: [...vals.map(v => ({ label: `X = ${v}`, value: v, primary: v === ai })), { label: 'X = 0', value: 0 }],
    });
    return typeof r.button === 'number' ? r.button : ai;
  }

  // ---------- priority stops (engine.stopFor) and trigger order
  async stopAt(g, q, step, active) {
    const mine = q === active;
    // (opponents' end steps already have their window: endOfTurn)
    if (step === 'end' && !mine) return;
    const key = `${mine ? 'my' : 'opp'}${step[0].toUpperCase()}${step.slice(1)}`;
    if (!this.full && !this.stops[key]) return;
    const where = { upkeep: 'upkeep', draw: 'draw step', combat: 'beginning of combat', end: 'end step' }[step];
    for (let i = 0; i < 4 && !g.over; i++) {
      const r = await this.instantWindow(g, q, `<b>${mine ? 'Your' : `${esc(active.name)}'s`} ${where}.</b> You stopped here: cast an instant or use an ability, or pass.`, true, true);
      if (!r) return;
      await this.castWithChoices(g, q, r.card);
    }
  }
  async orderTriggersAsync(g, p, group) {
    if (!this.orderTriggersOn) return null;
    const left = [...group], out = [];
    const label = t => `${t.o?.card.name || 'Trigger'}: ${t.label || { etb: 'enters', attack: 'attack trigger', upkeep: 'upkeep trigger', endstep: 'end step trigger', dies: 'dies trigger', cast: 'cast trigger', saga: 'chapter' }[t.kind] || t.kind || 'ability'}`;
    while (left.length > 1) {
      const r = await this.ui.ask(`<b>${left.length} of your triggers are waiting.</b> Choose which resolves ${out.length ? 'next' : 'first'}.`, {
        buttons: [...left.map((t, i) => ({ label: label(t), value: i, primary: i === 0 })), { label: 'Order them for me', value: 'auto' }],
      });
      if (r.button === 'auto' || typeof r.button !== 'number') break;
      out.push(left.splice(r.button, 1)[0]);
    }
    return [...out, ...left];
  }

  // ---------- helpers
  // Sources you tapped by hand this step whose mana is still unspent: click one to take the tap back
  takeBacks(g, p) { return p.battlefield.filter(o => g.canUntapForMana(p, o)); }
  // (rules 63, Sprint 8, 106.1b; rules-judge S7) A person tapping by hand chooses: the color of "X mana of any one color"
  // (Kami of Whispered Hopes, Sanctum Weaver, Baldur's Gate), or a land's own mana against the one of any color Chromatic
  // Lantern grants (Ancient Tomb). Asked through ui.ask, so replays have the answer; before, the engine picked
  async tapChoice63(g, p, o) {
    if (g.rules < 63 || g.sim || !this.ui || o.tapped) return null;
    const us = g.manaUnitsOf(p, o);
    const NAMES = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green', C: 'Colorless' };
    const md = us.find(u => u.mode62);
    if (md) {
      const own = md.own62.map((/** @type {string} */ c) => `{${c}}`).join('') || '{C}';
      const r = await this.ui.ask(`<b>${esc(o.card.name)}</b>: its own mana (${esc(own)} × ${us.length}), or one mana of any color?`, { buttons: [{ label: 'Its own mana', value: 'own', primary: true }, { label: 'One of any color', value: 'any' }] });
      return { mode63: r?.button === 'any' ? 'any' : 'own' };
    }
    const one = us.find(u => u.one62);
    if (one && one.colors.length > 1) {
      const r = await this.ui.ask(`<b>${esc(o.card.name)}</b>: add ${us.length} mana of which color?`, { buttons: one.colors.map((/** @type {string} */ c, /** @type {number} */ i) => ({ label: NAMES[c] || c, value: c, ...(c === one.pref62 || (!one.colors.includes(one.pref62) && i === 0) ? { primary: true } : {}) })) });
      return { ch63: one.colors.includes(r?.button) ? r.button : one.pref62 };
    }
    return null;
  }
  // Permanents you could tap for mana right now (lands, mana creatures and rocks, Cryptolith Rite creatures)
  manaSources(g, p) { return p.battlefield.filter(o => !o.tapped && g.manaUnitsOf(p, o).length); }
  poolNote(g, p) { if (g.infinite(p)) return ` <b>Unbounded mana this turn</b> (727.1c)${g.rules >= 22 && p.infiniteColors ? `: ${p.infiniteColors.map(c => `{${c}}`).join('')} as much as needed; other colors come from your lands and other sources` : ': costs are paid from it'}.`; const t = g.poolText(p); return t ? ` <b>Mana pool: ${esc(t)}</b> (spent first; it empties at the end of this step${this.takeBacks(g, p).length ? '; click a source you tapped to take its mana back' : ''}).` : ''; }
  candidates(g, p, e, src) {
    const prev = g.targetSrc;
    g.targetSrc = src;
    // (item 209, rules 17: only the permanents the effect's words allow, e.g. nonblack, mana value 3 or less, you control)
    const taken = e.more && g.rules >= 24 ? new Set((g.pickedTargets || []).map((/** @type {any} */ t) => t?.obj).filter(Boolean)) : null;
    try {
      const c = this.candidates0(g, p, e, src);
      // (rules 60) players who can't be targeted (hexproof, Teferi's Protection) aren't offered
      const players = g.rules >= 60 && c.players ? c.players.filter((/** @type {number} */ i) => g.validTarget({ player: i }, p, src)) : c.players;
      return c.objs ? { ...c, players, objs: c.objs.filter(o => targetFits(g, p, e, o, src) && !taken?.has(o)) } : { ...c, players };
    } finally { g.targetSrc = prev; }
  }
  candidates0(g, p, e, src) { return legalTargets(g, p, e, src); }
  async pickTarget(g, p, e, src) {
    // (rules 59, S4-2) "target spell you don't control" (Hullbreaker Horror): the opponents' spells on the stack, by name
    if (g.rules >= 59 && e.tg === 'spellNotMine59') {
      const spells = g.stack.filter((/** @type {any} */ it) => !it.ability && !it.countered && it.p && it.p.idx !== p.idx);
      if (!spells.length) return null;
      const none = e.upTo ? [{ label: 'No target', value: 'none' }] : [];
      const r = await this.ui.ask(`<b>${esc(src.card.name)}</b>: choose a spell you don't control`, {
        buttons: [...spells.map((/** @type {any} */ it, /** @type {number} */ i) => ({ label: `${it.o.card.name} (${g.pn(it.p)})`, value: `s${i}` })), ...none, { label: 'Let the AI pick', value: 'ai' }, { label: 'Cancel', value: 'cancel' }],
      });
      if (r.button === 'cancel') return 'cancel';
      if (r.button === 'none') return { none: true };
      const it = /^s\d+$/.test(String(r.button)) ? spells[+String(r.button).slice(1)] : null;
      return it ? { spell: it } : super.chooseTarget(g, p, e, src);
    }
    // (rules 70) the second reader's "target spell": the spells on the stack by name; "or permanent" is asked next
    if (g.rules >= 70 && e.k === 'aim67' && e.a.sp) {
      const spells = spells70(g, p, e, src);
      if (spells.length) {
        const r = await this.ui.ask(`<b>${esc(src.card.name)}</b>: choose a target spell`, { buttons: [...spells.map((/** @type {any} */ it, /** @type {number} */ i) => ({ label: `${it.o.card.name} (${it.p.name})`, value: `s${i}` })), ...(e.a.f ? [{ label: 'A permanent instead', value: 'perm' }] : []), ...(e.a.up ? [{ label: 'No target', value: 'none' }] : []), { label: 'Cancel', value: 'cancel' }] });
        if (r.button === 'none') return { none: true };
        const it = /^s\d+$/.test(String(r.button)) ? spells[+String(r.button).slice(1)] : null; if (it) return { spell: it };
        if (r.button !== 'perm') return 'cancel';
      } else if (!e.a.f) return e.a.up ? { none: true } : null;
    }
    const { objs = [], players = [] } = this.candidates(g, p, e, src);
    if (!objs.length && !players.length) return null;
    // (rules 67) a second-reader target: the ability's own words; cards outside the battlefield are offered by name
    if (e.k === 'aim67') {
      const n67 = e.upTo ? [{ label: 'No target', value: 'none' }] : [], far = objs.some(o => o.zone !== 'battlefield');
      const r = await this.ui.ask(`<b>${esc(src.card.name)}</b>: choose a target (${esc(e.text)})`, {
        ...(far ? {} : { objs }), players, buttons: [...(far ? objs.map(o => ({ label: `${o.card.name}${o.owner !== p.idx ? ` (${g.players[o.owner].name})` : ''}`, value: `o${o.iid}`, iid: o.iid })) : []), ...n67, { label: 'Let the AI pick', value: 'ai' }, { label: 'Cancel', value: 'cancel' }],
      });
      if (r.button === 'cancel') return 'cancel';
      if (r.button === 'none') return { none: true };
      if (r.button === 'ai') return super.chooseTarget(g, p, e, src);
      const c = r.obj || objs.find(o => `o${o.iid}` === r.button);
      return c ? { obj: c } : r.player != null ? { player: r.player } : super.chooseTarget(g, p, e, src);
    }
    // (item 389, rules 24) "up to one target": choosing none is allowed
    const none = g.rules >= 24 && e.upTo ? [{ label: 'No target', value: 'none' }] : [];
    const r = await this.ui.ask(`<b>${esc(src.card.name)}</b>: choose a target (${esc(e.k === 'damage' ? `${e.n} damage` : e.k)})`, {
      objs, players, buttons: [...none, { label: 'Let the AI pick', value: 'ai' }, { label: 'Cancel', value: 'cancel' }],
    });
    if (r.button === 'cancel') return 'cancel';
    if (r.button === 'none') return { none: true };
    if (r.button === 'ai') return super.chooseTarget(g, p, e, src);
    return r.obj ? { obj: r.obj } : { player: r.player };
  }
  async pickModes(g, p, o) {
    const m = o.fx.modes;
    if (g.rules >= 58) return this.pickModes58(g, p, o, m);
    const chosen = [];
    const n = m.up && g.evalCond(p, o, m.up.cond, { kicked: o.kicked }) ? m.up.n : m.n;
    for (let k = 0; k < Math.min(n, m.modes.length); k++) {
      const left = m.modes.filter(x => !chosen.includes(x));
      const r = await this.ui.ask(`<b>${esc(o.card.name)}</b>: choose a mode${k ? ' (or stop here)' : ''}`, {
        buttons: [...left.map(x => ({ label: x.map(e => e.k).join(' + '), value: x })), ...(k ? [{ label: 'Done', value: 'done' }] : []), { label: 'Cancel', value: 'cancel' }],
      });
      if (r.button === 'cancel') return null;
      if (r.button === 'done') break;
      chosen.push(r.button);
    }
    return chosen.flat();
  }
  // (rules 58, 700.2) The printed number of modes: Done only once the fewest the card allows are chosen (fewer only when
  // fewer modes can be chosen legally); modes without a legal target aren't offered; "you may choose the same mode more
  // than once" keeps every mode on offer (700.2d). The chosen modes are performed in printed order (700.2a).
  // (rules 59, 700.2b) a modal triggered or activated ability: the person chooses its modes as it goes on the stack
  // (for a trigger Cancel lets the AI choose: a trigger can't be cancelled)
  // (activated: Cancel cancels the activation, null)
  async chooseModesAsync(g, p, o, m, activated = false) {
    if (g.rules < 59) return undefined;
    const r = await this.pickModes58(g, p, o, m);
    return r ?? (activated ? null : super.chooseModes(g, p, o, m));
  }
  async pickModes58(g, p, o, m) {
    const { n, min, same } = modeCount58(g, p, o, m);
    const legal = m.modes.filter((/** @type {any[]} */ x) => modeLegal58(g, p, o, x));
    /** @type {any[][]} */ const chosen = [];
    // (Sprint 5) each button shows the mode as printed ("• Return target spell…"), when the card's bullets match its modes;
    // otherwise "Mode 2: draw + loseSelf", never an internal effect name alone
    const bullets = String(o.card?.text || '').split('\n').filter(l => l.trim().startsWith('•')).map(l => l.trim().slice(1).trim());
    const short = (/** @type {string} */ s) => (s.length > 90 ? `${s.slice(0, 87)}…` : s);
    const label = (/** @type {any[]} */ x) => {
      const i = m.modes.indexOf(x);
      if (bullets.length === m.modes.length && i >= 0) return short(bullets[i]);
      return `Mode ${i + 1}: ${x.map(e => (e.k === 'c51' ? 'card effect' : e.k)).join(' + ')}`;
    };
    for (let k = 0; k < n; k++) {
      const left68 = m.paws68 ? n - chosen.reduce((s, x) => s + m.paws68[m.modes.indexOf(x)], 0) : 0;
      const left = m.paws68 ? legal.filter((/** @type {any[]} */ x) => m.paws68[m.modes.indexOf(x)] <= left68) : same ? legal : legal.filter(x => !chosen.includes(x));
      if (!left.length) break;
      const r = await this.ui.ask(`<b>${esc(o.card.name)}</b>: choose a mode (${k + 1} of ${min < n ? `up to ${n}` : n})${k >= min ? ' or stop here' : ''}`, {
        buttons: [...left.map(x => ({ label: label(x), value: x })), ...(k >= min ? [{ label: 'Done', value: 'done' }] : []), { label: 'Cancel', value: 'cancel' }],
      });
      if (r.button === 'cancel') return null;
      if (r.button === 'done' && k >= min) break;
      const pick = left.find(x => x === r.button) || left.find(x => JSON.stringify(x) === JSON.stringify(r.button));
      if (!pick) return null;
      chosen.push(pick);
    }
    return chosen.sort((a, b) => m.modes.indexOf(a) - m.modes.indexOf(b)).flat();
  }
  // Choose targets (and modes) for a card, then cast it. Returns false if you cancelled
  async castWithChoices(g, p, o, extra = {}) {
    let effects = o.fx.type.permanent ? [] : o.fx.spell;
    if (!o.fx.type.permanent && o.fx.modes) { effects = await this.pickModes(g, p, o); if (!effects) return false; }
    const targets = [];
    g.pickedTargets = targets;
    try {
      for (const e of effects) {
        if (e.k === 'counter' || e.k === 'counterAbility' || e.k === 'copySpell') { targets.push(extra.spellTarget ? { spell: extra.spellTarget } : null); continue; }
        if (!needsTargetIn(e, g.rules)) { targets.push(null); continue; }
        const t = await this.pickTarget(g, p, e, o);
        if (t === 'cancel') return false;
        targets.push(t);
      }
    } finally { g.pickedTargets = null; }
    let auraTarget;
    if (o.fx.type.aura) {
      // (what it can enchant: "Enchant artifact" for Power Artifact, lands, any permanent, else creatures)
      const what = (o.card.text.match(/^enchant (\w+)/im) || [])[1]?.toLowerCase() || 'creature';
      const ok0 = x => (what === 'permanent' ? true : what === 'artifact' ? x.fx.type.artifact : what === 'land' ? x.fx.type.land : what === 'planeswalker' ? x.fx.type.planeswalker : x.fx.type.creature);
      // (rules 61) the whole enchant line when it is read ("Enchant Forest", "Enchant creature you control")
      const ok = x => { const r = g.rules >= 61 ? enchantOk61(g, o, x, p.idx) : null; return r == null ? ok0(x) : r; };
      const objs = g.players.flatMap(q => q.battlefield).filter(x => ok(x) && g.canTarget(p, x, o));
      const r = await this.ui.ask(`<b>${esc(o.card.name)}</b>: choose ${/^[aeiou]/.test(what) ? 'an' : 'a'} ${esc(what)} to enchant`, { objs, buttons: [{ label: 'Cancel', value: 'cancel' }] });
      if (!r.obj) return false;
      auraTarget = r.obj;
    }
    // Optional extra costs: kicker and buyback
    const opt = {};
    for (const [k, flag] of [['kicker', 'kick'], ['buyback', 'buyback']]) {
      if (!o.fx[k]) continue;
      const r = await this.ui.ask(`<b>${esc(o.card.name)}</b>: pay ${k} ${esc(o.fx[k])} as well (if you have the mana)?`, { buttons: [{ label: `Pay ${k}`, value: true, primary: true }, { label: 'No', value: false }] });
      opt[flag] = r.button === true;
    }
    // (spree modes are picked by what the mana pays for)
    const spree = !!o.fx.spree?.length;
    // (rules 37, 702.183a) tiered: you choose the mode, and pay its cost on top
    if (g.rules >= 37 && o.fx.tiered37?.length) {
      const r = await this.ui.ask(`<b>${esc(o.card.name)}</b> (tiered): choose one, and pay its cost as well`, { buttons: [...o.fx.tiered37.map((/** @type {any} */ tm, /** @type {number} */ k) => ({ label: `${tm.name} ${tm.cost}`, value: k, primary: k === 0 })), { label: 'Cancel', value: 'cancel' }] });
      if (typeof r.button !== 'number') return false;
      return g.cast(p, o, { tier37: r.button, auraTarget, response: extra.response, ...opt, mode: extra.mode });
    }
    return g.cast(p, o, { targets: spree ? undefined : targets, effects: spree ? undefined : effects, auraTarget, response: extra.response, ...opt, mode: extra.mode });
  }

  // ---------- your turn
  // A loop you've just played twice in a row: the last k actions (abilities and mana taps; with rules 7 also
  // sacrifices to an outlet and creature spells cast again) repeat the k before
  loopBlock() {
    const a = this.acts;
    const same = (x, y) => x.k === y.k && x.iid === y.iid && x.i === y.i && x.name === y.name && x.zone === y.zone;
    for (let k = 1; k <= 6 && a.length >= 2 * k; k++) {
      const last = a.slice(-k), prev = a.slice(-2 * k, -k);
      // (at least one ability: tapping lands alone isn't a loop)
      if (last.every((x, i) => same(x, prev[i])) && last.some(x => x.k !== 'mana')) return last;
    }
    return null;
  }
  // The loop shortcut: play the block again up to n times, checking every step; it stops at the first
  // action that can't be done the same way
  async repeatLoop(g, p, block, n) {
    // (rules 21, 727.1c) "As many times as needed": the loop is played three more times for real, and if each time leaves
    // more mana in the pool than the time before, the rest is a shortcut: unbounded mana for the turn (as the AI's mana
    // combos, comboplay.js). A loop that doesn't make more mana each time stops there, with the reason.
    if (n === 'unbounded') {
      const start = [...p.pool];
      const pools = [p.pool.length];
      for (let k = 0; k < 3; k++) {
        await this.repeatLoop(g, p, block, 1);
        if (g.over || p.lost) return;
        pools.push(p.pool.length);
        if (pools[k + 1] <= pools[k]) break;
      }
      if (pools.length === 4 && pools.every((v, i) => !i || v > pools[i - 1])) {
        p.infiniteMana = g.turn;
        p.infiniteColors = loopColors(start, p.pool);
        g.log(`${g.pn(p)} has repeated the loop three times, making ${pools[1] - pools[0]} more mana each time, and repeats it as often as needed: unbounded mana for the rest of the turn`, { kind: 'combo', rule: '727.1c' });
      } else g.log(`${g.pn(p)}'s loop doesn't make more mana each time (mana pool: ${pools.join(', ')}), so it can't be repeated as often as needed`, { kind: 'combo' });
      this.acts = [];
      return;
    }
    const { done, why } = await runLoopBlock(g, p, block, n);
    g.log(`${g.pn(p)} repeated the loop ${done} of ${n} times${why ? ` (stopped: ${esc(why)})` : ''}`, { kind: 'combo' });
    this.acts = [];
  }
  // (1.65.0) The loop runner: the count you picked or typed, with progress, Pause/Resume and Stop between repetitions,
  // and "answer yes/no questions the same way each time". data: the recorded answer { repeat, auto, stop? }; rec: its
  // place in the record (a stop by hand is written there, so a replay stops at the same repetition).
  async runLoop(g, p, block, data, rec) {
    const n = clampReps(data.repeat);
    this.loopCount = n;
    this.loopAuto = !!data.auto;
    const page = typeof document !== 'undefined' && !g.sim;
    const prog = page && !this.ui.replaying ? new LoopProgress(n, block.map(x => actionText(g, x)).join(' → ')) : null;
    const learned = data.auto && this.ui.autoAnswers ? (this.ui.learnAuto = new Set()) : null;
    let res;
    try {
      res = await runLoopBlock(g, p, block, n, {
        before: async done => {
          if (data.stop != null) return done >= data.stop ? 'stop' : undefined;
          if (!prog) return undefined;
          await prog.wait();
          if (prog.stopped && !this.ui.replaying) { this.ui.amend?.(g, rec, { stop: done }); return 'stop'; }
          return undefined;
        },
        after: async done => {
          if (!prog) return;
          prog.progress(done);
          g.emit('update');
          // (a moment for the page between repetitions, so the table stays responsive and Pause/Stop can be clicked)
          await sleep(0);
        },
      });
    } finally {
      if (learned) { for (const k of learned) this.ui.autoAnswers.delete(k); this.ui.learnAuto = null; }
    }
    prog?.finish(res.done, res.why);
    g.log(`${g.pn(p)} repeated the loop ${res.done} of ${n} times${res.why ? ` (stopped: ${esc(res.why)})` : ''}`, { kind: 'combo' });
    this.acts = [];
  }

  // (rules 53) Momir Basic: choose X (up to the mana you can pay), then the card to discard (momir.js)
  async momirAsk(g, p) {
    const max = momirMaxX(g, p);
    const vals = Array.from({ length: max + 1 }, (_, i) => max - i);
    const r = await this.ui.ask(`<b>Momir</b>: ${esc(MOMIR_TEXT)} Choose X (you can pay up to ${max}).`, { buttons: [...vals.map(v => ({ label: `X = ${v}`, value: v, primary: v === max })), { label: 'Cancel', value: 'cancel' }] });
    if (typeof r.button !== 'number') return false;
    const c = await this.ui.ask(`<b>Momir, X = ${r.button}</b>: click the card to discard`, { objs: [...p.hand], buttons: [{ label: 'Cancel', value: 'cancel' }] });
    if (!c.obj) return false;
    return momirActivate(g, p, r.button, c.obj);
  }
  async mainPhase(g, p, phase) {
    this.acts = [];
    for (let guard = 0; guard < 200 && !g.over && !p.lost; guard++) {
      // (also the top of your library with Courser of Kruphix and friends, and cards exiled "you may play")
      const top = p.library[p.library.length - 1];
      const elsewhere = [...p.exile.filter(o => o.mayPlay?.p === p.idx && o.mayPlay.until >= g.turn), ...(top && g.topPlayable(p, top) ? [top] : []), ...p.graveyard.filter(o => g.gyLandOk(p, o))];
      const lands = p.landsPlayed < g.landDrops(p) ?[...p.hand, ...elsewhere].filter(o => o.fx.type.land) : [];
      // Counterspells and copy effects need something on the stack, so they're offered in response windows instead
      const reactiveOnly = o => o.fx.spell.length && o.fx.spell.every(e => ['counter', 'counterAbility', 'copySpell'].includes(e.k)) || (g.rules >= 70 && !g.stack.length && reactive70(o));
      const spells = [...p.hand, ...p.command, ...elsewhere, ...p.graveyard].filter(o => !o.fx.type.land && g.canCast(p, o) && !reactiveOnly(o));
      const pws = p.battlefield.filter(o => o.fx.type.planeswalker && !o.usedPW && o.fx.pw.some(ab => o.loyalty + ab.cost + (g.rules >= 73 ? loyal73(g, p) : 0) >= 0));
      const equips = p.battlefield.filter(o => o.fx.equip && g.planPayment(p, g.equipCost(p, o), 0));
      const usable = (o, ab) => g.canActivate(p, o, ab), more70 = others70(g, p);
      // (you may use an ability as often as you can pay for it; {T} abilities stop once it's tapped)
      // (rules 54, Vanguard: the avatar's abilities, from the command zone)
      const avatar = g.vg54 && p.vanguard54 ? [p.vanguard54] : [];
      const abilities = [...p.battlefield, ...avatar, ...more70].filter(o => g.abilitiesOf(o).some(ab => usable(o, ab)));
      const outlets = [...p.battlefield, ...avatar].filter(o => o.fx.sacOutlet && !(o.fx.sacOutlet.tap && o.tapped));
      const cyclers = p.hand.filter(o => g.canCycle(p, o));
      const graveAbs = p.graveyard.filter(o => g.graveAbility(p, o) && !spells.includes(o));
      const vehicles = p.battlefield.filter(o => (o.fx.crew && !o.crewed && p.battlefield.some(c => c !== o && c.fx.type.creature && !c.tapped)) || g.canSaddle35(p, o));
      // Spirit Guides: exile from hand for mana (it stays in your pool until the phase ends)
      const guides = p.hand.filter(o => o.fx.handMana);
      const combos = this.readyCombos(g, p, phase).filter(r => r.payable);
      // Untapped mana sources: click one to tap it for mana yourself (it waits in your mana pool)
      const manaSrcs = this.manaSources(g, p);
      // (and sources you tapped by hand whose mana is unspent: click to take the tap back)
      const backs = this.takeBacks(g, p);
      const pingers = this.pingers(g, p);
      // Morph and disguise cards that can be cast face down, and face-down permanents that can be turned up
      const faceDowns = [...p.hand.filter(o => g.canCastFaceDown(p, o)), ...p.battlefield.filter(o => g.canTurnFaceUp(p, o))];
      const rooms = p.battlefield.filter(o => g.canUnlock(p, o));
      // Adventures and modal double-faced cards: the other face can be cast, or a land back played
      // (and bestow or mutate, other ways to cast a creature)
      const otherFaces = [...p.hand.filter(o => g.faceCastMode(p, o) || g.canPlayBackLand(p, o) || g.canBestow(p, o) || g.canMutate(p, o) || g.canCleave(p, o) || g.canFuse(p, o)), ...p.graveyard.filter(o => g.faceCastMode(p, o))];
      const objs = [...new Set([...lands, ...spells, ...pws, ...equips, ...abilities, ...outlets, ...cyclers, ...graveAbs, ...vehicles, ...guides, ...manaSrcs, ...backs, ...pingers, ...faceDowns, ...otherFaces, ...rooms])];
      const loop = this.loopBlock();
      const fromGy = spells.some(o => o.zone === 'graveyard') || graveAbs.length;
      // (how many plays are still open, so a pass is never by accident)
      const drops = g.landDrops(p) - p.landsPlayed;
      const playable = objs.filter(o => !manaSrcs.includes(o) || abilities.includes(o) || vehicles.includes(o)).length;
      const r = await this.ui.ask(`<b>Your ${phase === 'main1' ? 'first' : 'second'} main phase.</b> Click a highlighted card to play or use it, or a land or mana source to tap it for mana.${this.poolNote(g, p)}${drops > 1 && lands.length ? ` You have ${drops} land drops left.` : ''}${fromGy ? ' (Open your graveyard, or press G, to use the cards there.)' : ''}${top && g.topPlayable(p, top) ? ` Top of your library: ${g.cn(top)}.` : ''}${this.coach && !this.ui.replaying ? this.coachNote(g, p, phase, drops > 0 && lands.length > 0) : ''}`, {
        objs,
        buttons: [
          ...combos.map(c => ({ label: `Combo: ${c.combo.label}`, value: { combo: c.combo }, primary: true })),
          ...(canAnnounce(g, p) ? [{ label: announceLabel(p), value: 'announce' }] : []),
          ...(g.canCompanion(p) ? [{ label: `Companion: ${p.companion.card.name} to hand ({3})`, value: 'companion' }] : []),
          // (rules 53, Momir Basic games only: other games' buttons keep their numbers)
          ...(g.momir && canMomir(g, p) ? [{ label: `Momir: pay {X}, discard a card (X up to ${momirMaxX(g, p)})`, value: 'momir', primary: !lands.length }] : []),
          // (on this PC the loop runner below replaces these two; they stay for the old answers' numbering and online seats)
          ...(loop ? [{ label: `Repeat this loop ×10`, value: { repeat: 10 }, hidden: !!this.ui.panels }, { label: `Repeat ×99`, value: { repeat: 99 }, hidden: !!this.ui.panels }] : []),
          // (rules 21) a loop that taps something for mana can be repeated as many times as needed (727.1c)
          ...(loop && g.rules >= 21 && loop.some(x => x.k === 'mana') && !g.infinite(p) ? [{ label: 'Repeat as many times as needed (unbounded mana)', value: { repeat: 'unbounded' } }] : []),
          { label: `${phase === 'main1' ? 'Go to combat' : 'End turn'}${playable ? ` (${playable} playable)` : ''}`, value: 'pass', primary: !combos.length },
          { label: 'Let the AI play this phase', value: 'ai' },
        ],
        panel: loop && this.ui.panels && !this.ui.replaying ? (host, answer) => loopPanel(host, {
          g, p, block: loop, reps: this.loopCount, auto: this.loopAuto, answer,
          preview: n => previewLoop(g, p, loop, n),
        }) : null,
      });
      if (r.data?.repeat != null && loop) { await this.runLoop(g, p, loop, r.data, r.rec); continue; }
      if (r.button === 'pass' || r.button === 'cancel') return;
      if (r.button === 'ai') return super.mainPhase(g, p, phase);
      if (r.button === 'announce') { await announceHuman(g, p, this.ui); continue; }
      if (r.button === 'companion') { g.useCompanion(p); continue; }
      if (r.button === 'momir') { await this.momirAsk(g, p); continue; }
      if (r.button?.combo) { await g.goOff(p, r.button.combo); continue; }
      // (only the shortcut's own buttons: a text value has a .repeat function of its own)
      if (typeof r.button === 'object' && r.button?.repeat && loop) { await this.repeatLoop(g, p, loop, r.button.repeat); continue; }
      const o = r.obj;
      if (!o) continue;
      globalThis.document?.getElementById('zoneModal')?.setAttribute('hidden', '');
      // A source you tapped by hand: take its mana back, unless you meant its ability (Basalt Monolith's untap)
      if (backs.includes(o)) {
        const both = abilities.includes(o);
        const c = both ? (await this.ui.ask(`<b>${esc(o.card.name)}</b>: use its ability, or untap it and take its mana back?`, { buttons: [{ label: 'Use its ability', value: 'ab', primary: true }, { label: 'Take the mana back', value: 'back' }, { label: 'Cancel', value: 'cancel' }] })).button : 'back';
        if (c === 'back') { g.untapForMana(p, o); this.acts = []; continue; }
        if (c !== 'ab') continue;
      }
      // Walking Ballista: ping (or, with its {4} counter ability usable too, ask which)
      if (pingers.includes(o) && (!abilities.includes(o) || (await this.pingOrAbility(g, p, o)) === 'ping')) { await this.usePing(g, p, o); this.acts = []; continue; }
      if (manaSrcs.includes(o)) {
        // A mana creature or land with other abilities: ask which
        const other = abilities.includes(o) || vehicles.includes(o) || equips.includes(o) || outlets.includes(o);
        const c = other ? (await this.ui.ask(`<b>${esc(o.card.name)}</b>: tap it for mana, or use another ability?`, { buttons: [{ label: 'Tap for mana', value: 'mana', primary: true }, { label: 'Other ability', value: 'other' }, { label: 'Cancel', value: 'cancel' }] })).button : 'mana';
        if (c === 'mana') { if (g.tapForMana(p, o, await this.tapChoice63(g, p, o))) this.acts.push({ k: 'mana', iid: o.iid }); continue; }
        if (c !== 'other') continue;
      }
      if (guides.includes(o)) {
        const add = o.fx.handMana.map(c => `{${c}}`).join('');
        const c = spells.includes(o)
          ? (await this.ui.ask(`<b>${esc(o.card.name)}</b>: cast it, or exile it from your hand for ${add}?`, { buttons: [{ label: `Exile for ${add}`, value: 'exile', primary: true }, { label: 'Cast it', value: 'cast' }, { label: 'Cancel', value: 'cancel' }] })).button
          : 'exile';
        if (c === 'exile') g.exileForMana(p, o);
        else if (c === 'cast') await this.castWithChoices(g, p, o);
        continue;
      }
      if (rooms.includes(o) && !abilities.includes(o)) { await g.unlockRoom(p, o); this.acts = []; continue; }
      if (otherFaces.includes(o)) {
        const f = o.card.altFace;
        const opts = [
          ...(spells.includes(o) ? [{ label: `Cast ${o.card.name}`, value: 'front', primary: true }] : []),
          ...(f && g.faceCastMode(p, o) ? [{ label: `Cast ${f.name}${o.card.layout === 'adventure' ? ' (adventure)' : ''}`, value: 'face' }] : []),
          ...(f && g.canPlayBackLand(p, o) ? [{ label: `Play ${f.name} (land)`, value: 'land' }] : []),
          ...(g.canBestow(p, o) ? [{ label: `Bestow (${o.fx.bestow})`, value: 'bestow' }] : []),
          ...(g.canMutate(p, o) ? [{ label: `Mutate (${o.fx.mutate})`, value: 'mutate' }] : []),
          ...(faceDowns.includes(o) ? [{ label: 'Face down ({3})', value: 'down' }] : []),
          ...(g.canCleave(p, o) ? [{ label: 'Cleave (' + o.fx.cleave + ')', value: 'cleave' }] : []),
          ...(g.canFuse(p, o) ? [{ label: 'Fuse: cast both halves', value: 'fuse' }] : []),
        ];
        const c = opts.length === 1 ? opts[0].value : (await this.ui.ask(`<b>${esc(o.card.name)}${f ? ` // ${esc(f.name)}` : ''}</b>: how do you want to play it?`, { buttons: [...opts, { label: 'Cancel', value: 'cancel' }] })).button;
        if (c === 'cleave' || c === 'fuse') { await g.cast(p, o, { mode: { alt: c } }); this.acts = []; continue; }
        if (c === 'bestow') { await g.cast(p, o, { mode: { alt: 'bestow' } }); this.acts = []; continue; }
        if (c === 'mutate') {
          const t = await this.ui.ask(`<b>${esc(o.card.name)}</b>: mutate onto which creature? (on top: it takes this card's name and power/toughness)`, { objs: g.mutateTargets(p, o), buttons: [{ label: 'Cancel', value: 'cancel' }] });
          if (t.obj) await g.cast(p, o, { mode: { alt: 'mutate' }, mutateOnto: t.obj });
          this.acts = []; continue;
        }
        if (c === 'face') { await g.castFace(p, o); this.acts = []; continue; }
        if (c === 'land') { await g.playLand(p, o); continue; }
        if (c === 'down') { await g.cast(p, o, { mode: { alt: 'morph' } }); this.acts = []; continue; }
        if (c !== 'front') continue;
        await this.castWithChoices(g, p, o);
        continue;
      }
      if (faceDowns.includes(o)) {
        if (o.zone === 'battlefield') { await g.turnFaceUp(p, o); this.acts = []; continue; }
        const normal = (spells.includes(o) && g.castMode(p, o)?.alt !== 'morph') || lands.includes(o);
        const c = normal ? (await this.ui.ask(`<b>${esc(o.card.name)}</b>: ${lands.includes(o) ? 'play it' : 'cast it'}, or cast it face down as a 2/2 for {3}?`, { buttons: [{ label: lands.includes(o) ? 'Play it' : 'Cast it', value: 'normal', primary: true }, { label: 'Face down ({3})', value: 'down' }, { label: 'Cancel', value: 'cancel' }] })).button : 'down';
        if (c === 'down') { await g.cast(p, o, { mode: { alt: 'morph' } }); this.acts = []; continue; }
        if (c !== 'normal') continue;
      }
      if (lands.includes(o)) await g.playLand(p, o);
      else if (cyclers.includes(o) && (!spells.includes(o) || (await this.ui.ask(`<b>${esc(o.card.name)}</b>: cast it, or ${o.fx.cycling ? 'cycle' : 'channel'} it?`, { buttons: [{ label: 'Cast', value: 'cast', primary: true }, { label: o.fx.cycling ? `Cycle (${o.fx.cycling.cost})` : `Channel (${o.fx.channel.cost})`, value: 'cycle' }] })).button === 'cycle')) await g.cycle(p, o);
      else if (spells.includes(o)) {
        const from = o.zone;
        const done = await this.castWithChoices(g, p, o);
        // (rules 7) a creature spell with nothing to choose can be part of a loop (Food Chain + Squee)
        if (g.rules >= 7 && done && o.fx.type.creature && !o.fx.type.aura && !(o.card.manaCost || '').includes('{X}')) { this.acts.push({ k: 'cast', name: o.card.name, zone: from }); if (this.acts.length > 24) this.acts.shift(); continue; }
      } else if (graveAbs.includes(o)) await g.useGraveAbility(p, o, g.graveAbility(p, o));
      else if (vehicles.includes(o) && !abilities.includes(o) && !o.fx.crew) await this.saddle35(g, p, o);
      else if (vehicles.includes(o) && !abilities.includes(o)) {
        const crew = [];
        for (;;) {
          const power = crew.reduce((s, c) => s + g.power(c), 0);
          if (power >= o.fx.crew) break;
          const c = await this.ui.ask(`<b>Crew ${esc(o.card.name)}</b> (crew ${o.fx.crew}): tap creatures with total power ${o.fx.crew} or more (${power} so far)`, { objs: p.battlefield.filter(x => x !== o && x.fx.type.creature && !x.tapped && !(g.rules >= 78 && noCrew78(g, x)) && !crew.includes(x)), buttons: [{ label: 'Cancel', value: 'cancel' }] });
          if (!c.obj) break;
          crew.push(c.obj);
        }
        if (crew.reduce((s, c) => s + g.power(c), 0) >= o.fx.crew) await g.crew(p, o, crew);
      } else if (o.fx.type.planeswalker) {
        const opts = o.fx.pw.filter(ab => o.loyalty + ab.cost + (g.rules >= 73 ? loyal73(g, p) : 0) >= 0);
        const c = await this.ui.ask(`<b>${esc(o.card.name)}</b>: choose a loyalty ability`, { buttons: [...opts.map(ab => ({ label: `${ab.cost > 0 ? '+' : ''}${ab.cost}: ${ab.text.slice(0, 50)}`, value: ab })), { label: 'Cancel', value: 'cancel' }] });
        if (c.button && c.button !== 'cancel') await g.activatePW(p, o, c.button);
      } else if (o.fx.equip && equips.includes(o)) {
        const c = await this.ui.ask(`<b>${esc(o.card.name)}</b>: equip which creature?`, { objs: p.battlefield.filter(x => x.fx.type.creature), buttons: [{ label: 'Cancel', value: 'cancel' }] });
        if (c.obj) await g.equip(p, o, c.obj);
      } else if (o.fx.sacOutlet && outlets.includes(o)) {
        const c = await this.ui.ask(`<b>${esc(o.card.name)}</b>: sacrifice which creature?`, { objs: p.battlefield.filter(x => x.fx.type.creature && (x !== o || !o.fx.sacOutlet.other)), buttons: [{ label: 'Cancel', value: 'cancel' }] });
        if (c.obj) {
          const name = c.obj.card.name;
          await g.sacTo(p, o, c.obj);
          if (g.rules >= 7) { this.acts.push({ k: 'sac', iid: o.iid, name }); if (this.acts.length > 24) this.acts.shift(); continue; }
        }
      } else if (abilities.includes(o)) {
        const abs = g.abilitiesOf(o).filter(ab => usable(o, ab));
        let ab = abs[0];
        if (abs.length > 1 || o.fx.crew || g.canSaddle35(p, o)) {
          const c = await this.ui.ask(`<b>${esc(o.card.name)}</b>: which ability?`, { buttons: [...abs.map(a => ({ label: `${a.costs ? costText(a.costs) : `${a.cost}${a.tap ? '{T}' : ''}`}: ${a.text.slice(0, 50)}`, value: a })), ...(o.fx.crew ? [{ label: `Crew ${o.fx.crew}`, value: 'crew' }] : []), ...(g.canSaddle35(p, o) ? [{ label: `Saddle ${o.fx.saddle35}`, value: 'saddle' }] : []), { label: 'Cancel', value: 'cancel' }] });
          ab = c.button === 'cancel' ? null : c.button;
          if (ab === 'saddle') { await this.saddle35(g, p, o); ab = null; }
          if (ab === 'crew') {
            const crew = [];
            while (crew.reduce((s, x) => s + g.power(x), 0) < o.fx.crew) {
              const x = await this.ui.ask(`<b>Crew ${esc(o.card.name)}</b>: choose creatures to tap`, { objs: p.battlefield.filter(y => y !== o && y.fx.type.creature && !y.tapped && !crew.includes(y)), buttons: [{ label: 'Cancel', value: 'cancel' }] });
              if (!x.obj) break;
              crew.push(x.obj);
            }
            await g.crew(p, o, crew);
            ab = null;
          }
        }
        if (ab) {
          await g.activate(p, o, ab);
          this.acts.push({ k: 'ab', iid: o.iid, i: g.abilitiesOf(o).indexOf(ab) });
          if (this.acts.length > 24) this.acts.shift();
          continue;
        }
      }
      // (anything else breaks a loop in progress)
      this.acts = [];
    }
  }

  // Declare attackers (1.65.0). Root of the old multiplayer problem: "Attack <player>" answered the whole question, so
  // every selected creature went to that one player and a split attack couldn't be declared. Now:
  //  • on this PC the attack planner (attackplan.js) gives each creature its own target (players, planeswalkers,
  //    battles), and the finished plan is one recorded answer ({ d: { attack } });
  //  • on every seat (online friends too) "Send selected to <player>" buttons build a split attack step by step, and
  //    "Confirm attackers" declares it. Those buttons come after the old ones, so the old answers' numbers (and so
  //    replays from before 1.65.0) are unchanged: "Attack <player>" still sends whatever is selected and declares.
  // Creatures with 0 power can attack too (they're offered; "Select all" keeps its old meaning, creatures with power).
  async declareAttackers(g, p) {
    const eligible = p.battlefield.filter(o => g.canAttack(o));
    const ready = eligible.filter(o => g.power(o) > 0);
    if (!eligible.length) return [];
    const chosen = new Set();
    /** @type {Map<any, any>} creature → { player, obj? } sent so far with "Send selected to …" */
    const sent = new Map();
    // (the planner's starting point: creatures that must attack, at the target the engine would give them)
    const initial = new Map();
    const opps0 = g.opponents(p);
    for (const o of eligible) {
      if (o.goaded && o.goaded.until >= g.turn) { const others = opps0.filter(q => q.idx !== o.goaded.by); const q = [...(others.length ? others : opps0)].sort((a, b) => a.life - b.life)[0]; if (q) initial.set(o.iid, `p${q.idx}`); }
      else if (o.fx.mustAttack || (o.fx.condBuff?.mustAttack && g.condBuff(o)) || (g.rules >= 27 && o.mustAttack27 === g.turn)) { const q = this.weakestOpponent(g, p); if (q) initial.set(o.iid, `p${q.idx}`); }
    }
    const declare = list => { this.lastAttack = new Map(list.map(d => [d.o.iid, d.obj ? `o${d.obj.iid}` : `p${d.target}`])); return list; };
    for (;;) {
      const opps = g.opponents(p);
      // (and the battles and planeswalkers they can attack)
      const perms = g.alive().flatMap(q => q.battlefield.filter(o => g.attackable(p, o)));
      const n = chosen.size + sent.size;
      const usePanel = !!this.ui.panels && !this.ui.replaying;
      const hide = usePanel;
      for (const [o, t] of sent) initial.set(o.iid, t.obj ? `o${t.obj.iid}` : `p${t.target}`);
      const r = await this.ui.ask(`<b>Declare attackers.</b> ${usePanel ? 'Give each creature a target: select creatures (here or on your board), then click a player — or drag them onto a player. Confirm when the plan is ready.' : `Click creatures to add or remove them (${chosen.size} selected${sent.size ? `, ${sent.size} already sent` : ''}), then choose who to attack.`}`, {
        objs: eligible,
        buttons: [...(chosen.size ? opps.map(q => ({ label: `Attack ${q.name}${g.dealBetween(p.idx, q.idx) ? ' (breaks truce)' : ''}`, value: q.idx, primary: true, hidden: hide })) : []),
          ...(chosen.size ? perms.map(o => ({ label: `Attack ${o.card.name} (${o.fx.type.battle ? `${o.defense} defense` : `${o.loyalty} loyalty`})`, value: { attackObj: o.iid }, hidden: hide })) : []),
          { label: 'Select all', value: 'all', hidden: hide }, { label: 'No attack', value: 'none', hidden: hide },
          // (1.65.0) split attacks from the buttons alone
          ...(chosen.size && opps.length > 1 ? opps.map(q => ({ label: `Send selected to ${q.name}`, value: { send: q.idx }, hidden: hide })) : []),
          ...(sent.size ? [{ label: `Confirm attackers (${n})`, value: 'confirm', primary: !chosen.size, hidden: hide }] : []),
          { label: 'Let the AI attack', value: 'ai', hidden: hide }],
        panel: usePanel ? (host, answer) => {
          const api = attackPlanner(host, {
            g, p, view: this.ui.view, style: this.style, initial, last: this.lastAttack || null,
            done: v => answer({ attack: v === 'none' ? [] : v === 'ai' ? 'ai' : declToRecord(v) }),
          });
          return {
            onObj: o => api.toggle(o),
            onDrop: (iid, seat) => api.assignTo(iid, seat),
            key: e => { if (e.key === 'Enter') { api.confirm(); return true; } return false; },
            api,
          };
        } : null,
      });
      for (const o of eligible) this.ui.view?.cards.get(o.iid)?.classList.remove('chosen');
      // The planner's answer: the whole declaration at once, checked against the game as it is
      if (r.data?.attack !== undefined) {
        if (r.data.attack === 'ai') return declare(await super.declareAttackers(g, p));
        return declare(recordToDecl(g, p, r.data.attack));
      }
      const withSent = list => [...[...sent].map(([o, t]) => ({ o, ...t })), ...list];
      if (r.obj) { if (sent.has(r.obj)) sent.delete(r.obj); else chosen.has(r.obj) ? chosen.delete(r.obj) : chosen.add(r.obj); }
      else if (r.button === 'all') ready.forEach(o => { if (!sent.has(o)) chosen.add(o); });
      else if (r.button === 'none' || r.button === 'cancel') return [];
      else if (r.button === 'ai') return declare(await super.declareAttackers(g, p));
      else if (r.button === 'confirm') return declare(withSent([]));
      else if (typeof r.button === 'number') return declare(withSent([...chosen].map(o => ({ o, target: r.button }))));
      else if (r.button?.send != null) { for (const o of chosen) sent.set(o, { target: r.button.send }); chosen.clear(); }
      else if (r.button?.attackObj) {
        const t = g.objects.get(r.button.attackObj);
        if (t) return declare(withSent([...chosen].map(o => ({ o, target: t.fx.type.battle ? t.protector : t.controller, obj: t }))));
      }
      for (const o of [...chosen, ...sent.keys()]) this.ui.view?.cards.get(o.iid)?.classList.add('chosen');
    }
  }

  async declareBlockers(g, q, attackers) {
    const blocks = [];
    for (;;) {
      const free = q.battlefield.filter(o => o.fx.type.creature && !o.tapped && !blocks.some(b => b.b === o) && attackers.some(a => g.canBlock(o, a)));
      const incoming = attackers.reduce((s, a) => s + g.power(a), 0);
      // (with nothing able to block, the plain question is enough)
      const usePanel = !!this.ui.panels && !this.ui.replaying && free.length > 0;
      const r = await this.ui.ask(`<b>You're being attacked</b> by ${attackers.map(a => esc(a.card.name)).join(', ')} (${incoming} power). ${usePanel ? 'Select your creatures (here or on your board), then click the attacker they block.' : 'Click one of your creatures to block with it.'}`, {
        objs: usePanel ? [...free, ...attackers] : free, buttons: [{ label: blocks.length ? 'Done blocking' : 'No blocks', value: 'done', primary: true, hidden: usePanel }, { label: 'Let the AI block', value: 'ai', hidden: usePanel }],
        panel: usePanel ? (host, answer) => { const api = blockPlanner(host, { g, q, attackers, view: this.ui.view, done: v => answer({ block: v === 'ai' ? 'ai' : blocksToRecord(v) }) }); return { onObj: o => api.toggle(o), key: e => { if (e.key === 'Enter') { api.confirm(); return true; } return false; }, api }; } : null,
      });
      for (const o of free) this.ui.view?.cards.get(o.iid)?.classList.remove('chosen');
      // (1.116.0) the planner's answer: every block at once, checked against the game as it is
      if (r.data?.block !== undefined) return r.data.block === 'ai' ? super.declareBlockers(g, q, attackers) : recordToBlocks(g, q, attackers, r.data.block);
      if (r.button === 'ai') return super.declareBlockers(g, q, attackers);
      if (!r.obj) return blocks;
      const b = r.obj;
      const which = await this.ui.ask(`Block which attacker with <b>${esc(b.card.name)}</b>?`, { objs: attackers.filter(a => g.canBlock(b, a)), buttons: [{ label: 'Cancel', value: 'cancel' }] });
      if (which.obj) blocks.push({ b, a: which.obj });
    }
  }

  // ---------- instant-speed windows: only ask when you actually have something to cast
  instants(g, p, filter = (/** @type {any} */ _o) => true) {
    return p.hand.filter(o => !o.fx.type.land && instantSpeed(o) && g.canCast(p, o) && filter(o));
  }
  // Smart pass (item 119): "Pass to end of turn", "Pass to my turn", "Pass unless targeted". While one is on, response
  // windows and stops are passed without asking (blocks and your own main phases are still asked). The choice is a
  // recorded answer, so a replay sets the same mode at the same moment.
  passButtons(g, q) {
    return [{ label: 'Pass to end of turn', value: 'pass:eot' }, ...(g.active !== q.idx ? [{ label: 'Pass to my turn', value: 'pass:mine' }] : []), { label: 'Pass unless targeted', value: 'pass:target' }];
  }
  setPass(g, q, v) {
    this.passMode = v === 'pass:eot' ? { kind: 'eot', turn: g.turn } : v === 'pass:mine' ? { kind: 'mine' } : v === 'pass:target' ? { kind: 'target', turn: g.turn } : null;
  }
  skipping(g, q, item = null) {
    const m = this.passMode;
    if (!m) return false;
    if (m.kind === 'eot' && g.turn !== m.turn) { this.passMode = null; return false; }
    if ((m.kind === 'mine' || m.kind === 'target') && g.active === q.idx && g.turn !== m.turn) { this.passMode = null; return false; }
    if (m.kind === 'target' && item) {
      const hit = (item.targets || []).some(t => t && (t.player === q.idx || t.obj?.controller === q.idx));
      if (hit) return false;
    }
    return true;
  }
  async respond(g, q, item) {
    // (rules 15: the caster gets priority first, 117.3c; a person is asked about their own spell or ability only with
    // full control on, so other games don't get an extra prompt each time they cast)
    if (item.p === q && !(g.rules >= 15 && (this.full || this.hold))) return null;
    if (this.skipping(g, q, item)) return null;
    const fits = o => !o.fx.spell.some(e => e.k === 'counter') || (!item.ability && this.fits(o, item.o, g, item));
    const what = item.ability ? `${esc(item.o.card.name)}'s ability` : esc(item.o.card.name);
    for (let k = 0; k < 30; k++) {
      const options = this.instants(g, q, o => fits(o) && (!o.fx.spell.some(e => e.k === 'counterAbility') || item.ability));
      // (Full control: asked even with nothing to cast)
      // (Walking Ballista: ping in response, before removal lands on it)
      const pingers = this.pingers(g, q);
      const wizard = g.kingdoms && q.role?.id === 'wizard' && !q.role.up && !item.ability && k === 0;
      if (!options.length && !pingers.length && !wizard && !(this.full && k === 0)) return null;
      // (lands and mana sources can be tapped first, to choose what pays; a tap can be taken back)
      const mana = this.manaSources(g, q);
      const backs = this.takeBacks(g, q);
      const r = await this.ui.ask(`<b>${esc(item.p.name)}</b> ${item.ability ? 'uses' : 'casts'} <b>${what}</b>. ${options.length ? 'Respond?' : pingers.length ? `Ping with ${esc(pingers[0].card.name)} in response?` : 'You have nothing to respond with.'}${this.poolNote(g, q)}`, {
        objs: [...options, ...pingers, ...mana, ...backs], buttons: [{ label: 'Pass', value: 'pass', primary: true }, ...this.passButtons(g, q), ...(g.kingdoms && q.role?.id === 'wizard' && !q.role.up && !item.ability ? [{ label: 'Announce: The Wizard (exile this spell)', value: 'wizard' }] : [])],
      });
      if (r.button === 'wizard') return { announce: true };
      if (typeof r.button === 'string' && r.button.startsWith('pass:')) { this.setPass(g, q, r.button); return null; }
      if (!r.obj) return null;
      if (backs.includes(r.obj)) { g.untapForMana(q, r.obj); continue; }
      if (pingers.includes(r.obj) && !options.includes(r.obj)) { await this.usePing(g, q, r.obj); continue; }
      if (!options.includes(r.obj)) { g.tapForMana(q, r.obj, await this.tapChoice63(g, q, r.obj)); continue; }
      return { kind: 'human', card: r.obj, item };
    }
    return null;
  }
  async combatResponse(g, q, attackers) { return this.instantWindow(g, q, `<b>Attackers declared</b> against you: ${attackers.map(a => esc(a.card.name)).join(', ')}. Cast an instant?`, true, this.full); }
  async combatTrick(g, q) { return this.instantWindow(g, q, '<b>Blockers are declared.</b> Cast a combat trick?', false, this.full); }
  async respondToLoop(g, q, p) { return this.instantWindow(g, q, `<b>${esc(p.name)}</b> is looping a combo. Respond?`, false, this.full); }
  // (rules 14) Several replacement effects apply to one event and their order changes the result: which applies first
  // (616.1). options: [{ label, result }]; returns the index.
  async chooseReplacementAsync(g, p, options, now) {
    const r = await this.ui.ask(`<b>Several replacement effects apply</b> (${esc(now)}). Choose which applies first:`, {
      buttons: options.map((o, i) => ({ label: `${o.label} → ${o.result}`, value: i, primary: i === 0 })),
    });
    return typeof r.button === 'number' ? r.button : 0;
  }
  // (rules 13) "You may draw up to N cards" (Arcane Denial): how many
  async drawUpToAsync(g, p, src, max) {
    const r = await this.ui.ask(`<b>${esc(src?.card?.name || 'A card')}</b>: you may draw up to ${max} card${max === 1 ? '' : 's'}. How many?`, {
      buttons: Array.from({ length: max + 1 }, (_, k) => max - k).map((k, i) => ({ label: k ? `Draw ${k}` : 'Draw none', value: k, primary: i === 0 })),
    });
    return typeof r.button === 'number' ? r.button : max;
  }
  // (rules 12) Phyrexian mana: each symbol is paid with its color or 2 life. One button per complete payment.
  async phyrexianLifeAsync(g, p, src, info) {
    const r = await this.ui.ask(`<b>${esc(src?.card?.name || 'This')}</b> has ${info.symbols} Phyrexian mana symbol${info.symbols === 1 ? '' : 's'} (${info.colors.map(c => `{${esc(c)}/P}`).join('')}): pay each with that color's mana or 2 life. You have ${info.life} life.`, {
      buttons: info.options.map((k, i) => ({ label: k === 0 ? 'Pay with mana' : k === info.symbols ? `Pay ${2 * k} life` : `Pay ${2 * k} life and the rest with mana`, value: k, primary: i === 0 })),
    });
    return typeof r.button === 'number' ? r.button : info.options[0];
  }
  // (rules 10, loops.js) An optional trigger of yours keeps a loop going: how many more times (0 stops it)
  async loopRepsAsync(g, p, info) {
    const r = await this.ui.ask(`<b>A loop of your triggers keeps repeating</b> (${esc(info.sources.join(' + '))}, ${info.reps} times so far; each time: ${esc(info.change)}). ${esc(info.source)}'s trigger is optional, so you choose when it stops.`, {
      buttons: [{ label: 'Stop the loop', value: 0, primary: true }, { label: '10 more times', value: 10 }, { label: '100 more times', value: 100 }],
    });
    return typeof r.button === 'number' ? r.button : 0;
  }
  // (rules 10) A chain of triggers the loop watcher couldn't classify reached the safety limit: go on, or end as a draw
  async loopBackstopAsync(g, p, info) {
    const r = await this.ui.ask(`<b>${info.n.toLocaleString('en')} triggers have resolved this turn</b> (${esc(info.sources.join(', '))}) and the chain hasn't ended. Keep resolving, or end the game as a draw?`, {
      buttons: [{ label: 'Keep going', value: 'go' }, { label: 'End as a draw', value: 'draw', primary: true }],
    });
    return r.button === 'go';
  }
  async endOfTurn(g, q, active) {
    for (let i = 0; i < 4; i++) {
      const r = await this.instantWindow(g, q, `<b>End of ${esc(active.name)}'s turn.</b> Use your open mana?`, true, i === 0 && (this.full || !!this.stops.oppEnd));
      if (!r) return;
      await this.castWithChoices(g, q, r.card);
    }
  }
  // Activated abilities you could use at instant speed right now (Grim Monolith's untap, a Clue, a pinger)
  instantAbilities(g, q) { return q.battlefield.filter(o => g.abilitiesOf(o).some(ab => !ab.sorcery && g.canActivate(q, o, ab))); }
  async useAbility(g, q, o) {
    const abs = g.abilitiesOf(o).filter(ab => !ab.sorcery && g.canActivate(q, o, ab));
    let ab = abs[0];
    if (abs.length > 1) {
      const c = await this.ui.ask(`<b>${esc(o.card.name)}</b>: which ability?`, { buttons: [...abs.map(a => ({ label: `${a.costs ? costText(a.costs) : `${a.cost}${a.tap ? '{T}' : ''}`}: ${a.text.slice(0, 50)}`, value: a })), { label: 'Cancel', value: 'cancel' }] });
      ab = c.button === 'cancel' ? null : c.button;
    }
    if (ab) await g.activate(q, o, ab);
  }
  // always: ask even with nothing to cast (a stop you set, or Full control), for the first question
  async instantWindow(g, q, text, withAbilities = false, always = false) {
    let r = null;
    if (this.skipping(g, q)) return null;
    for (let k = 0; k < 30 && !g.over; k++) {
      const options = this.instants(g, q, o => !o.fx.spell.some(e => e.k === 'counter' || e.k === 'counterAbility' || e.k === 'copySpell'));
      const abil = withAbilities ? this.instantAbilities(g, q).filter(o => !options.includes(o)) : [];
      // (Walking Ballista can ping at instant speed in every window)
      const pingers = this.pingers(g, q).filter(o => !options.includes(o));
      // (turning a face-down permanent up is a special action: any time you have priority)
      const faceUps = q.battlefield.filter(o => g.canTurnFaceUp(q, o));
      if (!options.length && !abil.length && !pingers.length && !faceUps.length && !(always && k === 0)) return null;
      const mana = this.manaSources(g, q).filter(o => !abil.includes(o));
      const backs = this.takeBacks(g, q);
      r = await this.ui.ask(`${text}${abil.length ? ' (or use an ability)' : ''}${faceUps.length ? ' (or turn a face-down creature face up)' : ''}${pingers.length ? ` (or remove a counter from ${esc(pingers[0].card.name)} to ping)` : ''}${!options.length && !abil.length && !pingers.length && !faceUps.length ? ' (You have nothing to play right now.)' : ''}${this.poolNote(g, q)}`, { objs: [...options, ...abil, ...pingers, ...faceUps, ...mana, ...backs], buttons: [{ label: 'Pass', value: 'pass', primary: true }, ...this.passButtons(g, q)] });
      if (typeof r.button === 'string' && r.button.startsWith('pass:')) { this.setPass(g, q, r.button); return null; }
      if (!r.obj) return null;
      if (faceUps.includes(r.obj)) { await g.turnFaceUp(q, r.obj); r = null; continue; }
      if (backs.includes(r.obj)) {
        const both = abil.includes(r.obj);
        const c = both ? (await this.ui.ask(`<b>${esc(r.obj.card.name)}</b>: use its ability, or untap it and take its mana back?`, { buttons: [{ label: 'Use its ability', value: 'ab', primary: true }, { label: 'Take the mana back', value: 'back' }] })).button : 'back';
        if (c === 'back') { g.untapForMana(q, r.obj); r = null; continue; }
      }
      if (pingers.includes(r.obj) && (!abil.includes(r.obj) || (await this.pingOrAbility(g, q, r.obj)) === 'ping')) { await this.usePing(g, q, r.obj); r = null; continue; }
      if (options.includes(r.obj)) break;
      if (abil.includes(r.obj)) {
        // (a mana rock with another ability: ask which)
        const both = g.manaUnitsOf(q, r.obj).length && !r.obj.tapped;
        const c = both ? (await this.ui.ask(`<b>${esc(r.obj.card.name)}</b>: tap it for mana, or use its ability?`, { buttons: [{ label: 'Use ability', value: 'ab', primary: true }, { label: 'Tap for mana', value: 'mana' }, { label: 'Cancel', value: 'cancel' }] })).button : 'ab';
        if (c === 'ab') await this.useAbility(g, q, r.obj);
        else if (c === 'mana') g.tapForMana(q, r.obj, await this.tapChoice63(g, q, r.obj));
      } else g.tapForMana(q, r.obj, await this.tapChoice63(g, q, r.obj));
      r = null;
    }
    if (!r?.obj) return null;
    // Targets are chosen here so the engine can cast it straight away
    const effects = r.obj.fx.spell;
    const targets = [];
    g.pickedTargets = targets;
    try { for (const e of effects) { const t = needsTargetIn(e, g.rules) ? await this.pickTarget(g, q, e, r.obj) : null; if (t === 'cancel') return null; targets.push(t); } } finally { g.pickedTargets = null; }
    return { card: r.obj, targets, human: true };
  }

  // ---------- targets for abilities (planeswalkers, triggers), discards, mulligan bottoms
  async chooseTargetAsync(g, p, e, src) {
    const t = await this.pickTarget(g, p, e, src);
    return t === 'cancel' || !t ? super.chooseTarget(g, p, e, src) : t;
  }
  async pickFromHand(g, p, n, text) {
    const chosen = [];
    while (chosen.length < n) {
      const r = await this.ui.ask(`${text} (${chosen.length} of ${n} chosen)`, {
        objs: p.hand.filter(o => !chosen.includes(o)), buttons: [{ label: 'Let the AI choose', value: 'ai' }],
      });
      if (!r.obj) return null;
      chosen.push(r.obj);
    }
    return chosen;
  }
  async chooseDiscard(g, p, n) {
    if (n <= 0) return [];
    return (await this.pickFromHand(g, p, n, `<b>Discard ${n} card${n === 1 ? '' : 's'}.</b> Click cards in your hand`)) || super.chooseDiscard(g, p, n);
  }
  async bottomCards(g, p, n) {
    if (n <= 0) return [];
    return (await this.pickFromHand(g, p, n, `<b>Mulligan:</b> choose ${n} card${n === 1 ? '' : 's'} to put on the bottom of your library`)) || super.bottomCards(g, p, n);
  }

  // ---------- other decisions
  async keepHand(g, p) {
    // (item 2101) a read of the hand with a suggestion; advice only, the game never reads it
    // (the buttons stay as they were: a seat nobody answers for takes the main one, and that must not change)
    let read = '';
    try {
      const deal = g.start12?.deal && g.start12.deal !== 'honest' ? DEALS[g.start12.deal]?.label : null;
      read = handFanHtml(p.hand.map(o => o.card), esc) + handReadHtml(readHand({ hand: p.hand.map(o => o.card), library: p.library.map(o => o.card), commanders: p.commanders || [], mulligans: p.mulligans || 0, freeMull: !!g.format?.freeMull, deal }), esc, symbolize);
    } catch { read = ''; }
    // (item 2128) Commander's first mulligan is free: the button says so
    const free = !!g.format?.freeMull && !p.mulligans;
    const r = await this.ui.ask(`<b>Opening hand</b> (${p.hand.length} cards, ${p.hand.filter(o => o.fx.type.land).length} lands${p.mulligans ? `, mulligan ${p.mulligans}` : ''}). Keep it?${read}`, {
      buttons: [{ label: 'Keep', value: true, primary: true }, { label: free ? 'Mulligan (free)' : 'Mulligan', value: false }],
    });
    return r.button !== false;
  }
  // Scry / surveil: decide each card, top card first
  async chooseScryAsync(g, p, cards, kind) {
    const keep = [], away = [];
    for (let i = 0; i < cards.length; i++) {
      const o = cards[i];
      const r = await this.ui.ask(`<b>${kind === 'scry' ? 'Scry' : 'Surveil'} ${cards.length}</b> (card ${i + 1}): ${g.cn(o)}${o.card.manaCost ? ` ${esc(o.card.manaCost)}` : ''} · ${esc(o.card.typeLine || '')}`, {
        buttons: [{ label: 'Keep on top', value: 'keep', primary: true }, { label: kind === 'scry' ? 'Bottom' : 'Graveyard', value: 'away' }, { label: 'Let the AI decide', value: 'ai' }],
      });
      if (r.button === 'ai') { const rest = super.chooseScry(g, p, cards.slice(i), kind); return { keep: [...keep, ...rest.keep], away: [...away, ...rest.away] }; }
      (r.button === 'away' ? away : keep).push(o);
    }
    return { keep, away };
  }
  // Picking cards from a library, graveyard or the top cards (dig, regrow, reanimate)
  async chooseCardsAsync(g, p, cards, n, text) {
    const chosen = [];
    while (chosen.length < Math.min(n, cards.length)) {
      const left = cards.filter(o => !chosen.includes(o)).sort((a, b) => a.card.name.localeCompare(b.card.name));
      // Identical cards (25 Forests) share one button with a count
      // (another player's permanent says whose it is, so two of the same name aren't one button)
      const label = o => `${o.card.name}${o.zone === 'graveyard' && o.owner !== p.idx ? ` (${g.players[o.owner].name})` : o.zone === 'battlefield' && o.controller !== p.idx ? ` (${g.players[o.controller].name})` : ''}`;
      const groups = new Map();
      for (const o of left) { const k = label(o); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); }
      const r = await this.ui.ask(`${text}${n > 1 && n < 99 ? ` (${chosen.length} of up to ${n})` : ''}`, {
        buttons: [...[...groups].map(([k, os]) => ({ label: os.length > 1 ? `${k} ×${os.length}` : k, value: os[0], iid: os[0].iid })),
          ...(chosen.length ? [{ label: 'Done', value: 'done', primary: true, keep: true }] : []), { label: 'Let the AI choose', value: 'ai', keep: true }],
      });
      if (r.button === 'ai') return chosen.length ? chosen : null;
      if (r.button === 'done' || r.button === 'cancel') break;
      chosen.push(r.button);
    }
    return chosen;
  }
  // Paying a cost: you choose what to sacrifice, tap or discard (a cost has to be paid in full)
  async chooseCostAsync(g, p, cards, n, text) {
    if (cards.length <= n) return cards;
    const chosen = [];
    while (chosen.length < n) {
      const left = cards.filter(o => !chosen.includes(o));
      const onBf = left.every(o => o.zone === 'battlefield');
      const r = await this.ui.ask(`<b>${text}</b>${n > 1 ? ` (${chosen.length} of ${n})` : ''}${onBf ? ': click a highlighted card' : ''}`, onBf
        ? { objs: left, buttons: [{ label: 'Let the AI choose', value: 'ai' }] }
        : { buttons: [...left.map(o => ({ label: o.card.name, value: o, iid: o.iid })), { label: 'Let the AI choose', value: 'ai', keep: true }] });
      const pick = r.obj || (r.button && r.button !== 'ai' ? r.button : null);
      if (!pick) break;
      chosen.push(pick);
    }
    if (chosen.length < n) chosen.push(...[...cards].filter(o => !chosen.includes(o)).sort((a, b) => this.value(g, a) - this.value(g, b)).slice(0, n - chosen.length));
    return chosen;
  }
  // Library searches (tutors): you choose from every card the search can find
  async pickTutorAsync(g, p, e) {
    const okType = o => tutorFits(g, e, o);
    const lib = p.library.filter(okType);
    if (!lib.length) return null;
    const r = await this.chooseCardsAsync(g, p, lib, 1, `<b>Search your library</b>${e.types?.length ? ` for a ${e.types.join(' or ')} card` : ''}${e.gy ? ' (it goes to your graveyard)' : e.bf ? ' (onto the battlefield)' : e.top ? ' (it goes on top)' : ''}`);
    return r?.[0] || super.pickTutor(g, p, e);
  }
  // (Phase 2F-7) "Choose a creature type" as a spell resolves: the types on the battlefield, or the AI's choice
  async chooseTypeAsync(g, p, src, types) {
    const r = await this.ui.ask(`<b>${esc(src.card.name)}</b>: choose a creature type`, {
      buttons: [...types.slice(0, 40).map(t => ({ label: t[0].toUpperCase() + t.slice(1), value: t })), { label: 'Let the AI choose', value: 'ai', keep: true }],
    });
    return r?.button && r.button !== 'ai' ? r.button : null;
  }
  // (rules 7) Demonic Consultation: name a card in your library, or one that isn't there (exiling the whole library)
  async chooseConsultNameAsync(g, p, src, wantEmpty) {
    const r = await this.ui.ask(`<b>${esc(src.card.name)}</b>: choose a card name. Cards are exiled from the top until that card is revealed.`, {
      buttons: [{ label: 'Name a card in my library', value: 'lib', primary: !wantEmpty }, { label: "Name a card that isn't there (exile my whole library)", value: 'none', primary: wantEmpty }],
    });
    if (r.button === 'none') return null;
    const seen = new Set();
    const lib = p.library.filter(o => !seen.has(o.card.name) && seen.add(o.card.name));
    const pick = lib.length ? (await this.chooseCardsAsync(g, p, lib, 1, `<b>${esc(src.card.name)}</b>: name a card`))?.[0] : null;
    return pick?.card.name || null;
  }
  // (rules 7) Tainted Pact: take this card, or keep exiling
  async takePactCardAsync(g, p, c, wantEmpty) {
    const r = await this.ui.ask(`<b>Tainted Pact</b> exiled <b>${esc(c.card.name)}</b> (${p.library.length} cards left in your library). Put it into your hand?`, {
      buttons: [{ label: 'Take it', value: 'take', primary: !wantEmpty }, { label: 'Keep exiling', value: 'more', primary: wantEmpty }],
    });
    return r.button === 'take';
  }
  // (rules 7) Chain of Smog: copy it (choosing a new target), or let it end
  async chainCopyTarget(g, p, src) {
    const opts = g.alive().map(q => ({ label: q === p ? 'Copy it, targeting me' : `Copy it, targeting ${q.name}`, value: q.idx }));
    const r = await this.ui.ask(`<b>${esc(src.card.name)}</b>: you may copy it and choose a new target.`, { buttons: [{ label: "Don't copy", value: 'no', primary: true }, ...opts] });
    return typeof r.button === 'number' ? r.button : null;
  }
  // (rules 7) "You may pay {4}. If you do, …" (Nim Deathmantle)
  // (Phase 2E-1) A punisher aimed at this seat: let the opponent draw, or refuse and take the rest
  async chooseOfferAsync(g, q, p, src, e) {
    const r = await this.ui.ask(`<b>${esc(src.card.name)}</b>: let ${esc(p.name)} draw ${e.n} card${e.n === 1 ? '' : 's'}? If you refuse, they mill cards and you take damage or lose life equal to their total mana value.`, { buttons: [{ label: `Let them draw ${e.n}`, value: 'yes', primary: true }, { label: 'Refuse', value: 'no' }] });
    return r.button !== 'no';
  }
  // (rules 35) Saddle: click creatures to tap until their power adds up
  async saddle35(g, p, o) {
    const crew = [];
    while (crew.reduce((s, x) => s + g.power(x), 0) < o.fx.saddle35) {
      const x = await this.ui.ask(`<b>Saddle ${esc(o.card.name)}</b> (saddle ${o.fx.saddle35}): tap other creatures with total power ${o.fx.saddle35} or more`, { objs: p.battlefield.filter(y => y !== o && y.fx.type.creature && !y.tapped && !crew.includes(y)), buttons: [{ label: 'Cancel', value: 'cancel' }] });
      if (!x.obj) return false;
      crew.push(x.obj);
    }
    return g.saddle35(p, o, crew);
  }
  // (rules 67) "you may …" and a choice from a short list (play67.js)
  async confirm67Async(g, p, src, what) {
    const r = await this.ui.ask(`<b>${esc(src.card.name)}</b>: ${esc(what)}?`, { buttons: [{ label: 'Yes', value: 'yes', primary: true }, { label: 'No', value: 'no' }] });
    return r.button === 'yes';
  }
  async pick67Async(g, p, src, what, list) {
    const r = await this.ui.ask(`<b>${esc(src.card.name)}</b>: ${esc(what)}`, { buttons: list.map((/** @type {string} */ x, /** @type {number} */ i) => ({ label: x, value: `i${i}`, primary: i === 0 })) });
    const i = Number(String(r.button).slice(1));
    return i >= 0 && i < list.length ? i : 0;
  }
  async confirmPayAsync(g, p, src, cost, what) {
    const r = await this.ui.ask(`<b>${esc(src.card.name)}</b>: pay ${esc(cost)} to ${esc(what)}?`, { buttons: [{ label: `Pay ${cost}`, value: 'pay', primary: true }, { label: "Don't pay", value: 'no' }] });
    return r.button === 'pay';
  }
  async considerDeal(g, q, from, kind = 'truce', rounds = 2) {
    // (plain text of the deal; outside a browser, as in the fuzz tests, the tags are just dropped)
    const dealText = plainOf(g.dealText(kind, from, q, kind === 'gangUp' ? g.players[g.archenemy] : null, rounds));
    const r = await this.ui.ask(`<b>${esc(from.name)}</b> offers you a deal: ${esc(dealText)}.`, {
      buttons: [{ label: 'Accept', value: true, primary: true }, { label: 'Decline', value: false }],
    });
    return r.button === true;
  }
  proposeDeal() { return null; }
  // (rules 23) Bots make these offers; a person decides for themselves
  offerDraw() { return false; }
  redirectOffer() { return null; }
  async considerDraw(g, q, from) {
    const r = await this.ui.ask(`<b>${esc(from.name)}</b> offers the table a draw: the game ends with no winner if everyone agrees.`, {
      buttons: [{ label: 'Agree to the draw', value: true }, { label: 'Play on', value: false, primary: true }],
    });
    return r.button === true;
  }
  async considerRedirect(g, p, q, e, src, orig, alt) {
    const r = await this.ui.ask(`<b>${esc(q.name)}</b> asks you to aim <b>${esc(src.card.name)}</b> at <b>${esc(alt.card.name)}</b> (${esc(g.players[alt.controller].name)}'s) instead of <b>${esc(orig.card.name)}</b>.`, {
      objs: [alt, orig],
      buttons: [{ label: `Target ${alt.card.name}`, value: true }, { label: `Keep ${orig.card.name}`, value: false, primary: true }],
    });
    return r.button === true || r.obj === alt;
  }
  // (item 208) "Counter target spell unless its controller pays {N}", aimed at your spell: you choose whether to pay
  async payUnlessAsync(g, p, src, e, item) {
    const r = await this.ui.ask(`<b>${esc(src.card.name)}</b> (${esc(g.players[src.controller]?.name || '')}): pay {${e.unless}}, or <b>${esc(item.o.card.name)}</b> is countered?`, {
      buttons: [{ label: `Pay {${e.unless}}`, value: 'pay', primary: true }, { label: "Don't pay", value: 'no' }, { label: 'Let the AI decide', value: 'ai' }],
    });
    return r.button === 'ai' ? super.payUnless(g, p, src, e, item) : r.button === 'pay';
  }
  // Rhystic Study and friends: you choose whether to pay
  async payTaxAsync(g, p, src, t) {
    const owner = g.players[src.controller];
    const what = (t.effects || []).map(e => (e.k === 'draw' ? 'draws a card' : e.k === 'treasure' ? 'makes a Treasure' : 'gets its effect')).join(', ') || 'gets its effect';
    const r = await this.ui.ask(`<b>${esc(src.card.name)}</b> (${esc(owner?.name || '')}): pay {${t.tax}}, or ${esc(owner?.name || 'its controller')} ${what}?`, {
      buttons: [{ label: `Pay {${t.tax}}`, value: 'pay', primary: true }, { label: "Don't pay", value: 'no' }, { label: 'Let the AI decide', value: 'ai' }],
    });
    return r.button === 'ai' ? super.payTax(g, p, src, t) : r.button === 'pay';
  }
}
