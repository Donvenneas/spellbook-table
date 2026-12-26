// The Host a table sheet (Round 12, fourth study, MANAFOLD-STUDY items 2319 to 2327, 2329): a short form with good
// defaults (name, players, the bracket and level slider over a bar graph, bots that fill empty seats, Precons only,
// budget, table rules with how much tables mind them, chat, a welcome line), a summary above the main button, and the
// last table remembered. It only fills in the setup screen and opens the lobby or starts the game: the game itself is
// set up and saved exactly as from the setup screen. Our own design and words.
import { esc, store } from './util.js';
import { LEVELS, levelLabel, levelBars, levelHelp, hostSummary, PRECON_LOCKS, cleanHostPrefs, HOST_DEFAULTS, cleanWelcome, ruleWithWeight } from './host14.js';

const KEY = 'ct.host14';
let el = null;

/**
 * deps: { rules: { key, label, weight }[], chosenRules: string[], apply(t) (fills the setup screen and goes on) }
 */
export function openHostSheet(deps) {
  el?.remove();
  let t = cleanHostPrefs(store(KEY) || HOST_DEFAULTS);
  let ruleSet = new Set(deps.chosenRules || []);
  el = document.createElement('div');
  el.id = 'hostSheet';
  el.className = 'modal host14-modal';
  el.hidden = true;
  document.body.append(el);
  const draw = () => {
    const lv = LEVELS[t.level];
    el.innerHTML = `<div class="modal-card host14" role="dialog" aria-modal="true" aria-labelledby="h14Title">
      <div class="modal-head"><div><h2 id="h14Title">Host a table</h2><p class="muted">Good defaults are already set: change only what you care about.</p></div><button class="btn ghost" id="h14Close">Close</button></div>
      <div class="host14-body">
        <label class="h14-field"><span>Table name</span><input class="input" id="h14Name" maxlength="40" placeholder="Your table" value="${esc(t.name)}"></label>
        <div class="h14-field"><span>Players</span><div class="seg" role="group" aria-label="Players">${[2, 3, 4].map(n => `<button class="${t.players === n ? 'on' : ''}" data-h="players" data-v="${n}" ${n === 3 ? 'disabled title="Three-player tables are not supported yet"' : ''}>${n} players</button>`).join('')}</div></div>
        <label class="h14-field h14-switch"><input type="checkbox" id="h14Bots" ${t.bots ? 'checked' : ''}> <span><b>Fill empty seats with bots</b><small class="muted">Start now: each AI seat can be opened to a friend during the game (Invite window), who takes it over.</small></span></label>
        <div class="h14-field ${t.precons ? 'locked' : ''}"><span>Bracket and level</span>
          <div class="h14-bars" aria-hidden="true">${levelBars().map((b, i) => `<i style="--h:${b.h}%" class="${i === t.level ? 'on' : i < t.level ? 'below' : ''}"></i>`).join('')}</div>
          <input type="range" id="h14Level" min="0" max="${LEVELS.length - 1}" value="${t.precons ? 1 : t.level}" ${t.precons ? 'disabled' : ''} aria-valuetext="${esc(levelLabel(lv))}" aria-label="Bracket and level">
          <b class="h14-level">${esc(t.precons ? 'Bracket 2 · Mid' : levelLabel(lv))}</b><small class="muted">${esc(t.precons ? PRECON_LOCKS.level : levelHelp(lv))}</small></div>
        <label class="h14-field h14-switch"><input type="checkbox" id="h14Precons" ${t.precons ? 'checked' : ''}> <span><b>Precons only</b><small class="muted">Locks to Bracket 2 · turns off budget and table rules</small></span></label>
        <label class="h14-field ${t.precons ? 'locked' : ''}"><span>Budget</span><select class="input" id="h14Budget" ${t.precons ? 'disabled' : ''}><option value="">No ceiling</option><option value="casual" ${t.budget === 'casual' ? 'selected' : ''}>Casual (about $2 a card)</option><option value="mid" ${t.budget === 'mid' ? 'selected' : ''}>Mid (about $10 a card)</option><option value="collector" ${t.budget === 'collector' ? 'selected' : ''}>Collector (about $50 a card)</option></select>${t.precons ? `<small class="muted">${PRECON_LOCKS.budget}</small>` : ''}</label>
        <fieldset class="h14-field ${t.precons ? 'locked' : ''}" ${t.precons ? 'disabled' : ''}><legend>Keep off the table</legend>${deps.rules.map(r => `<label class="h14-rule"><input type="checkbox" data-rule="${esc(r.key)}" ${ruleSet.has(r.key) ? 'checked' : ''}> ${esc(ruleWithWeight(r))}</label>`).join('')}${t.precons ? `<small class="muted">${PRECON_LOCKS.rules}</small>` : ''}</fieldset>
        <label class="h14-field"><span>Chat</span><select class="input" id="h14Chat"><option value="text">Text in the game</option><option value="voice" ${t.chat === 'voice' ? 'selected' : ''}>Voice elsewhere</option></select></label>
        <label class="h14-field"><span>Welcome line</span><input class="input" id="h14Welcome" maxlength="120" placeholder="Casual, no stax please" value="${esc(t.welcome)}"><small class="muted">Friends see it on the table card and in the lobby.</small></label>
        <p><button class="btn small ghost" id="h14Reset">Reset to defaults</button></p>
      </div>
      <div class="host14-foot"><span class="muted" id="h14Sum">${esc(hostSummary({ ...t, level: LEVELS[t.level], rules: [...ruleSet] }))}</span><button class="btn primary" id="h14Go">${t.bots ? 'Create table & sit down' : 'Create table & open the lobby'}</button></div></div>`;
  };
  draw();
  requestAnimationFrame(() => { el.hidden = false; });
  const close = () => { el.hidden = true; setTimeout(() => el?.remove(), 0); };
  el.addEventListener('click', e => {
    const b = /** @type {HTMLElement} */ (e.target).closest('button');
    if (!b) return;
    if (b.id === 'h14Close') close();
    else if (b.id === 'h14Reset') { t = { ...HOST_DEFAULTS }; ruleSet = new Set(); draw(); }
    else if (b.dataset.h === 'players') { t.players = +(b.dataset.v || 4); draw(); }
    else if (b.id === 'h14Go') {
      store(KEY, t);
      close();
      deps.apply({ ...t, level: LEVELS[t.level], rules: t.precons ? [] : [...ruleSet] });
    }
  });
  el.addEventListener('input', e => {
    const x = /** @type {HTMLInputElement} */ (e.target);
    if (x.id === 'h14Level') {
      t.level = +x.value;
      const lv = LEVELS[t.level];
      el.querySelectorAll('.h14-bars i').forEach((b, i) => { b.classList.toggle('on', i === t.level); b.classList.toggle('below', i < t.level); });
      /** @type {HTMLElement} */ (el.querySelector('.h14-level')).textContent = levelLabel(lv);
      /** @type {HTMLElement} */ (el.querySelector('.h14-level + small')).textContent = levelHelp(lv);
      x.setAttribute('aria-valuetext', levelLabel(lv));
    }
    if (x.id === 'h14Name') t.name = x.value.replace(/[\u0000-\u001f<>]/g, ' ').slice(0, 40);
    if (x.id === 'h14Welcome') t.welcome = cleanWelcome(x.value);
    const sum = el.querySelector('#h14Sum');
    if (sum) sum.textContent = hostSummary({ ...t, level: LEVELS[t.level], rules: [...ruleSet] });
  });
  el.addEventListener('change', e => {
    const x = /** @type {HTMLInputElement} */ (e.target);
    if (x.id === 'h14Bots') t.bots = x.checked;
    else if (x.id === 'h14Precons') t.precons = x.checked;
    else if (x.id === 'h14Budget') t.budget = x.value;
    else if (x.id === 'h14Chat') t.chat = x.value === 'voice' ? 'voice' : 'text';
    else if (x.dataset.rule) { if (x.checked) ruleSet.add(x.dataset.rule); else ruleSet.delete(x.dataset.rule); }
    else return;
    draw();
  });
}
