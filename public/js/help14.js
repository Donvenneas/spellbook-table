// Comfort, learning and keeping it running (Round 12, fourth study, MANAFOLD-STUDY sections AC to AE, items 2379 to
// 2403): the offers you answered "Not now" to, kept in one place; quiet hours; plain words for brackets; a short
// glossary; the first-game-with-friends checklist; "new since your last visit" dots; how old prices are; saved links
// that may be stale. Pure functions; our own words.

/** (item 2379) the offers the game makes once, with where to change each */
export const OFFERS = {
  tilt: 'Tilt your phone to bring cards to life',
  notify: 'Game notifications',
  tour: 'The tours of new screens',
  install: 'Add the game to your home screen',
  landscape: 'Turn the phone sideways for the full table',
  vibrate: 'Vibration cues',
};
/** an answered offer: 'yes', 'no' or undefined; a cleaned copy of what's saved @param {any} saved */
export const cleanOffers = saved => Object.fromEntries(Object.keys(OFFERS).filter(k => saved?.[k] === 'yes' || saved?.[k] === 'no').map(k => [k, saved[k]]));

/** (item 2386) quiet hours: true when now is inside [from, to) in local hours (wrapping past midnight) */
export function quietNow(q, now = new Date()) {
  if (!q || !Number.isInteger(q.from) || !Number.isInteger(q.to) || q.from === q.to) return false;
  const h = now.getHours();
  return q.from < q.to ? h >= q.from && h < q.to : h >= q.from || h < q.to;
}

/** (item 2387) plain words for the brackets, for new players */
export const PLAIN_BRACKETS = { 1: 'Just for fun', 2: 'Casual', 3: 'Upgraded', 4: 'Strong', 5: 'Tournament' };
/** (item 2391) Low / Mid / High inside a bracket, in one sentence */
export const LEVEL_HELP = 'Low, Mid and High split each bracket by how strong a deck is inside it (Game Changers, tutors, combos, fast mana and the curve): a High 3 is close to a 4, a Low 3 close to a 2.';

/** (item 2395) the glossary: words underlined where they appear, with a one-line meaning */
export const GLOSSARY = {
  'Game Changer': 'A card on the official Game Changers list: strong enough that brackets count them (none in 1 and 2, up to three in 3).',
  'Rule 0': 'The talk before a game where a table agrees on house rules, like allowing a banned card.',
  'bracket': 'The official 1 to 5 scale of how strong a Commander deck is, from just for fun to tournament.',
  'stax': 'Cards that slow everyone down with taxes and locks; many casual tables keep them off.',
  'tutor': 'A card that searches your library for another card.',
  'ramp': 'Cards that give you more mana sooner: mana rocks, mana creatures and land searches.',
  'mulligan': 'Shuffling your opening hand away for a new one; the first one is free in Commander.',
  'goldfish': 'Playing a deck alone, with nobody in the way, to see how fast it comes together.',
  'precon': 'A preconstructed deck, sold ready to play; about bracket 2.',
};
/**
 * Wrap the first use of each glossary word in a text (already HTML-escaped) in a <span class="gloss"> with its meaning.
 * @param {string} html @param {(s: string) => string} esc
 */
export function glossify(html, esc) {
  const done = new Set();
  // (only the text between tags: never inside an attribute or a tooltip already added)
  return String(html).split(/(<[^>]*>)/).map(part => {
    if (part.startsWith('<')) return part;
    let out = part;
    for (const [w, mean] of Object.entries(GLOSSARY)) {
      if (done.has(w)) continue;
      const re = new RegExp(`(^|[^\\w-])(${w.replace(/ /g, '\\s')}s?)(?!\\w)`, 'i');
      const m = re.exec(out);
      if (!m) continue;
      done.add(w);
      const at = m.index + m[1].length;
      const tag = `<span class="gloss" tabindex="0" data-tip="${esc(mean)}">${m[2]}</span>`;
      // (the rest of this text is searched for the other words, past the new tag)
      out = out.slice(0, at) + `\u0000${done.size}\u0000` + out.slice(at + m[2].length);
      out = out.replace(`\u0000${done.size}\u0000`, () => `\u0001${tag.length}:${encodeURIComponent(tag)}\u0001`);
    }
    return out.replace(/\u0001\d+:([^\u0001]*)\u0001/g, (_, t) => decodeURIComponent(t));
  }).join('');
}

/**
 * (item 2393) the first game with friends, as a checklist from the room's state.
 * @param {{ roomOpen: boolean, linkCopied: boolean, joined: number, friends: number, decks: number, started: boolean }} s
 */
export function friendsChecklist(s) {
  return [
    { k: 'open', text: 'Open the lobby', done: s.roomOpen },
    { k: 'link', text: 'Send each friend their link (Copy, or the QR code)', done: s.linkCopied },
    { k: 'join', text: `Friends join (${s.joined} of ${s.friends})`, done: s.friends > 0 && s.joined >= s.friends },
    { k: 'deck', text: `Each friend chooses a deck (${s.decks} of ${s.friends})`, done: s.friends > 0 && s.decks >= s.friends },
    { k: 'start', text: 'Load decks & shuffle up', done: s.started },
  ];
}

/**
 * (item 2396) the start-screen tiles that have something new since the version you last opened.
 * @param {string} seen the last version you opened @param {Record<string, string>} since tile → the version it changed in
 */
export function newSince(seen, since) {
  const v = s => String(s || '0').split('.').map(n => +n || 0);
  const newer = (a, b) => { const x = v(a), y = v(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
  return Object.entries(since).filter(([, ver]) => !seen || newer(ver, seen)).map(([k]) => k);
}
export const TILE_SINCE = { wizard: '1.109.0', tables: '1.109.0', cmddraft: '1.108.0', library: '1.110.0', progress: '1.110.0' };

/** (item 2400) how old prices are, in words */
export const priceAge = (at, now = Date.now()) => { if (!at) return ''; const m = Math.round((now - at) / 60000); return m < 1 ? 'prices from just now' : m < 60 ? `prices from ${m} minute${m === 1 ? '' : 's'} ago` : `prices from ${Math.round(m / 60)} hour${m < 90 ? '' : 's'} ago`; };

/** (item 2402) a kept table link older than a week may be stale (a host's address changes each time it starts) */
export const staleLink = (at, now = Date.now()) => !!at && now - at > 7 * 864e5;

/** (item 2388) a settings change as a short line to undo: "Changed: Tilt · on" */
export const changedLine = (label, value) => `Changed: ${label} · ${value === true ? 'on' : value === false ? 'off' : value}`;
