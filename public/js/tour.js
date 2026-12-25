// First-run tour: a few steps that point at the main controls. Shown once (remembered in the browser
// profile) and reopened with the Tour button. Steps whose control isn't on screen are skipped.
const STEPS = [
  { sel: '#seats', title: 'Four seats', text: 'Each seat takes a deck: paste a list, a link (Archidekt, Moxfield bookmarklet, MTGGoldfish, EDHTop16…), "random", or leave it empty for a random deck. The menu next to the name picks who plays it: an AI style, you, or a friend online.' },
  { sel: '#tableBracket', title: 'Brackets', text: "Commander Brackets 1–5 shape random decks and how sharply the AI plays. Every loaded deck also shows its estimated bracket, and Commander Spellbook's." },
  { sel: '#btnCedh', title: 'Quick tables', text: 'Seat four competitive decks, browse the real tournament meta from EDHTop16, or deal a table of random decks from one bracket.' },
  { sel: '#btnLoad', title: 'Start a game', text: 'Loads the four decks (card data and art from Scryfall, kept for offline play) and shuffles up. Use the timeline to pause, step, rewind or save the game as a replay.' },
  { sel: '#btnBatch', title: 'Batch and tournaments', text: 'Play many games at full speed to compare decks: win rates, game speed, which combos land, and which cards show up in wins. Every deck also learns from its games.' },
  { sel: '#btnLobby', title: 'Play with friends', text: 'Set a seat to "A friend plays this seat", open the lobby, and send the link, QR code or join code. It works on your home network, or over the internet through a free Cloudflare tunnel.' },
  { sel: '#btnPuzzles', title: 'More ways to play', text: 'Win-this-turn puzzles, draft and sealed pods from real sets, a deck library in the game folder, and hotseat games for several people on one PC.' },
  { sel: '#btnDisplay', title: 'Make it yours', text: 'Board backgrounds, colors for color blindness, larger text, and fewer animations. Explain makes the log say why the AI made each play.' },
];

// (Round 12, item 2296) the one-minute tour of the deck window (deckwiz13.js)
const WIZARD_STEPS = [
  { sel: '#wizSteps', title: 'Three steps', text: 'Commander, Wizard, Your deck. You can go back to any step you have been to.' },
  { sel: '#wizQ', title: 'Search by words', text: 'Type colors, a theme, a bracket and a budget, like "esper control b3 $150". Each part becomes a chip you can remove.' },
  { sel: '.wiz-shelf', title: 'Commanders to try', text: 'The most played commanders and the newest ones. Click one to brief the Wizard.' },
  { sel: '.wiz-combos', title: 'Start from a combo', text: 'Pick a combo: you get commanders that can play it, and the build puts its pieces in.' },
  { sel: '.wiz-side', title: 'Other ways in', text: 'Paste a list, start an empty 99 with suggestions beside it, or import the public decks of an Archidekt user.' },
];
// (Round 12, items 2389, 2390) Find a table and the deck page
const TABLES_STEPS = [
  { sel: '#tablesTitle', title: 'Tables you know', text: 'Every table runs on its host\'s PC, so this lists yours and the ones whose links you were sent.' },
  { sel: '#tablesLink', title: 'Keep a friend\'s table', text: 'Paste a join link here: its table card comes with it (name, bracket, seats, rules).' },
  { sel: '#tablesFilters', title: 'Filters', text: 'Bracket, budget, what a table keeps off, chat, and which tables to show.' },
  { sel: '[data-act="host"]', title: 'Host a table', text: 'A short form with good defaults: players, bracket and level, bots, rules, then sit down.' },
];
const DECK_STEPS = [
  { sel: '.wiz-reads', title: 'Read-outs', text: 'How fast it wins alone, its bracket and level, chips, the price, the curve, and mana made against pips.' },
  { sel: '.wiz-goals', title: 'Goals', text: 'Move a goal and the deck page suggests swaps. Your list stays as it is until you accept one.' },
  { sel: '.wiz-drawer', title: 'Suggested and Maybe', text: 'Each suggestion names the card it would replace. Maybe holds cards you set aside.' },
  { sel: '.wiz-dh-acts', title: 'Save and more', text: 'Undo, Optimize, Save, and ⋯ for seats, the builder, a share link or a picture.' },
];
const TOURS = { setup: STEPS, wizard: WIZARD_STEPS, tables: TABLES_STEPS, deck: DECK_STEPS };

let running = false;
export function startTour(onDone, which = 'setup') {
  const steps = (TOURS[which] || STEPS).filter(s => { const el = document.querySelector(s.sel); return el && el.offsetParent; });
  if (!steps.length || running) return;
  running = true;
  let i = 0;
  const shade = document.createElement('div');
  shade.className = 'tour-shade';
  const ring = document.createElement('div');
  ring.className = 'tour-ring';
  const box = document.createElement('div');
  box.className = 'tour-box';
  document.body.append(shade, ring, box);
  const end = () => { running = false; shade.remove(); ring.remove(); box.remove(); window.removeEventListener('resize', show); onDone?.(); };
  function show() {
    const s = steps[i];
    const el = document.querySelector(s.sel);
    el.scrollIntoView({ block: 'nearest' });
    const r = el.getBoundingClientRect();
    Object.assign(ring.style, { left: `${r.left - 6}px`, top: `${r.top - 6}px`, width: `${r.width + 12}px`, height: `${Math.min(r.height, innerHeight * 0.6) + 12}px` });
    box.innerHTML = `<small>${i + 1} of ${steps.length}</small><b>${s.title}</b><p>${s.text}</p>
      <div class="tour-btns"><button class="btn ghost small" data-t="skip">Skip the tour</button>${i ? '<button class="btn small" data-t="back">Back</button>' : ''}<button class="btn primary small" data-t="next">${i === steps.length - 1 ? 'Done' : 'Next'}</button></div>`;
    // Below the control or above it, whichever has room; over its top edge when it fills the screen
    const h = box.offsetHeight || 190;
    const left = Math.max(12, Math.min(r.left, innerWidth - box.offsetWidth - 12));
    let top;
    if (innerHeight - r.bottom >= h + 24) top = r.bottom + 14;
    else if (r.top >= h + 24) top = r.top - h - 14;
    else top = Math.max(12, Math.min(r.top + 12, innerHeight - h - 12));
    Object.assign(box.style, { left: `${left}px`, top: `${top}px`, bottom: 'auto' });
    box.querySelector('[data-t="next"]').focus();
  }
  box.addEventListener('click', e => {
    const t = e.target.closest('[data-t]')?.dataset.t;
    if (t === 'skip') end();
    else if (t === 'back') { i--; show(); }
    else if (t === 'next') { if (++i >= steps.length) end(); else show(); }
  });
  box.addEventListener('keydown', e => { if (e.key === 'Escape') end(); });
  window.addEventListener('resize', show);
  show();
}
