// Vanguard (ROADMAP 743, FORGE-STUDY F26; Comprehensive Rules 902), from rules 54.
//  • Each player has one vanguard card, an avatar, face up in the command zone for the whole game (902.3). It changes
//    the starting life (20 plus or minus its life modifier, 902.4) and the starting and maximum hand size (seven plus
//    or minus its hand modifier, 902.5, 902.5b); its abilities work from the command zone (902.7).
//  • An avatar's text is read by the usual card reader (effects.js). The engine plays these readings from the command
//    zone (the hooks are marked "rules 54, Vanguard"): anthems and keywords for your creatures, upkeep and end step
//    triggers, "whenever you cast", "whenever a creature dies", draw step and combat damage triggers, extra land
//    drops, cost reductions, activated abilities and sacrifice outlets. Only avatars whose whole text is read that way
//    are offered (avatarReading); the others are listed in UNSUPPORTED_MECHANICS.md.
//  • The avatars are picked on the setup screen (or at random) and saved in the game's setup, with their text and
//    modifiers, so replays never depend on Scryfall answering the same later.
// Our own build from the Comprehensive Rules: nothing here is taken from any other program.
import { sf, normalize } from './scryfall.js';
import { analyzeCard } from './effects.js';
import { store, esc } from './util.js';

export const VANGUARD_RULES = 54;
const BASE_HAND = 7;

// ---------- the avatar cards (setup screen; Scryfall once, then kept in this browser profile)
// (Scryfall's bulk files leave out the hand and life modifiers, so the avatars come from a search, like planes)
const KEY = 'ct.vanguard';
/** A Scryfall card as the setup keeps it @param {any} raw */
export function slimAvatar(raw) {
  const c = normalize(raw);
  const mod = v => { const n = parseInt(String(v ?? '0').replace('+', ''), 10); return Number.isFinite(n) ? Math.max(-20, Math.min(40, n)) : 0; };
  return { id: c.id, name: c.name, typeLine: c.typeLine, text: c.text, imgSmall: c.imgSmall, imgNormal: c.imgNormal, set: c.set, cn: c.cn, hand: mod(raw.hand_modifier), life: mod(raw.life_modifier) };
}
/** Every avatar Scryfall has (cached) @param {(msg: string) => void} [onStatus] @returns {Promise<any[]>} */
export async function vanguardCards(onStatus = () => {}) {
  const have = store(KEY);
  // (a saved list must have the modifiers: one with none at all came from a card file, not Scryfall's search)
  if (Array.isArray(have) && have.length >= 20 && have.every(c => typeof c?.name === 'string' && Number.isFinite(c.hand) && Number.isFinite(c.life)) && have.some(c => c.hand || c.life)) return have;
  onStatus('Fetching the Vanguard avatars from Scryfall…');
  const out = [];
  let url = `/cards/search?unique=cards&order=name&q=${encodeURIComponent('t:vanguard')}`;
  for (let page = 0; url && page < 4; page++) {
    // (always Scryfall's own answer: the saved card file has no hand or life modifiers)
    const j = await sf(url, { remote: true });
    for (const raw of j.data || []) if (raw?.layout === 'vanguard' && typeof raw.name === 'string' && raw.hand_modifier != null && raw.life_modifier != null) out.push(slimAvatar(raw));
    url = j.has_more && typeof j.next_page === 'string' ? j.next_page.replace(/^https:\/\/api\.scryfall\.com/, '') : null;
  }
  if (!out.length) throw new Error('Scryfall sent no avatars with hand and life modifiers');
  store(KEY, out);
  return out;
}

// ---------- reading an avatar
// The reading of an avatar as a card (the setup keeps only what it needs)
/** @param {any} c */
export function avatarCard(c) {
  const card = { id: c.id, name: c.name, typeLine: c.typeLine || 'Vanguard', text: c.text || '', manaCost: '', cmc: 0, colors: [], colorIdentity: [], keywords: [], imgSmall: c.imgSmall || '', imgNormal: c.imgNormal || '', set: c.set || '', cn: c.cn || '', layout: 'vanguard', hand: c.hand | 0, life: c.life | 0, fx: /** @type {any} */ (null) };
  card.fx = analyzeCard(card);
  return card;
}
// Avatars the reader reads, but not as printed (kept out until their reading is fixed)
export const MISREAD = {
  'Enigma Sphinx Avatar': 'the artifact is chosen at random, the reading searches for one',
  'Flametongue Kavu Avatar': 'the damage is a random number',
  'Figure of Destiny Avatar': '"fewer than X +1/+1 counters" isn\'t checked',
  'Chronatog Avatar': '"you skip your next turn" isn\'t read',
  'Orcish Squatters Avatar': 'the mana is one {C} for each land, read as one {C}',
  'Morinfen Avatar': 'the life lost is one for each permanent, read as 1',
  'Viridian Zealot Avatar': 'the search for the sacrificed creature\'s name isn\'t read',
  'Raksha Golden Cub Avatar': '"creatures you control get +0/+1" isn\'t read',
  'Bosh, Iron Golem Avatar': 'the sacrificed artifact\'s mana value isn\'t checked against X',
  'Maro Avatar': 'tapping a creature as a cost isn\'t read',
  'Ashling, the Extinguisher Avatar': '"only once and only during your turn" isn\'t read',
  'Diamond Faerie Avatar': 'its {S} cost needs snow mana',
  'Necropotence Avatar': '"if it\'s not the first turn of the game" isn\'t read',
  'Dauntless Escort Avatar': 'exalted given to creatures isn\'t counted by the engine',
  'Ashnod': 'its trigger is read for permanents on the battlefield only',
  'Sisay': 'the extra mana is read for permanents on the battlefield only',
  'Birds of Paradise Avatar': 'the granted mana ability is read for permanents on the battlefield only',
  'Heartwood Storyteller Avatar': 'the tax on opponents isn\'t read',
};
// The readings the Vanguard hooks play from the command zone (fields of a card's reading, effects.js)
const PLAYED = new Set(['anthem', 'upkeep', 'endstep', 'onCast', 'onDeath', 'watch', 'extraLands', 'costReduce', 'abilities', 'sacOutlet']);
// (fields every reading has, with nothing in them)
const QUIET = new Set(['type', 'subtypes', 'text']);
const WATCHED = new Set(['drawStep', 'allyCombat']);
const empty = v => v == null || v === false || v === 0 || v === '' || (Array.isArray(v) && !v.length) || (v instanceof Set && !v.size) || (typeof v === 'object' && !Array.isArray(v) && !(v instanceof Set) && !Object.keys(v).length);
/** What of an avatar is played: { ok, played: [field…], why } @param {any} card (from avatarCard) */
export function avatarReading(card) {
  const fx = card.fx;
  const played = [];
  if (MISREAD[card.name]) return { ok: false, played, why: MISREAD[card.name] };
  if (fx.unread?.length) return { ok: false, played, why: `not read: ${fx.unread.join(' / ')}` };
  for (const [k, v] of Object.entries(fx)) {
    if (QUIET.has(k) || empty(v)) continue;
    if (!PLAYED.has(k)) return { ok: false, played, why: `read as ${k}, which the engine plays only on the battlefield` };
    if (k === 'anthem' && (v.tribe === 'equipped' || v.cond || v.perCounter || v.perOther || v.kw.includes('exalted'))) return { ok: false, played, why: 'an anthem the command zone hook doesn\'t play' };
    if (k === 'watch' && v.some((/** @type {any} */ w) => !WATCHED.has(w.ev) || w.effects.some((/** @type {any} */ e) => e.k === 'c50'))) return { ok: false, played, why: 'a trigger the command zone hook doesn\'t play' };
    played.push(k);
  }
  return played.length ? { ok: true, played, why: '' } : { ok: false, played, why: 'nothing read' };
}
/** The avatars that are offered: their whole text is played (names, in order) @param {any[]} all */
export function playableAvatars(all) { return all.filter(c => avatarReading(avatarCard(c)).ok); }

// Each seat's avatar: the one picked on the setup screen, else one at random from the playable ones (Math.random is
// fine here: the pick is saved in the game's setup)
/** @param {any[]} all @param {(string | null | undefined)[]} picks @param {number} n */
export function pickAvatars(all, picks, n) {
  const ok = playableAvatars(all);
  if (!ok.length) throw new Error('no playable Vanguard avatars');
  return Array.from({ length: n }, (_, i) => ok.find(c => c.name === picks[i]) || ok[Math.floor(Math.random() * ok.length)]);
}
/** A replay's avatars, checked (untrusted file) @param {any} v @param {number} n */
export function checkedAvatars(v, n) {
  if (!Array.isArray(v) || v.length !== n) return null;
  const s = (/** @type {any} */ x, max) => (typeof x === 'string' ? x.slice(0, max) : '');
  const out = v.map(c => (c && typeof c.name === 'string' && Number.isFinite(c.hand) && Number.isFinite(c.life)
    ? { id: s(c.id, 80), name: s(c.name, 120), typeLine: s(c.typeLine, 60) || 'Vanguard', text: s(c.text, 2000), imgSmall: s(c.imgSmall, 300), imgNormal: s(c.imgNormal, 300), set: s(c.set, 12), cn: s(c.cn, 12), hand: Math.max(-20, Math.min(40, c.hand | 0)), life: Math.max(-20, Math.min(40, c.life | 0)) }
    : null));
  return out.every(Boolean) ? out : null;
}

// ---------- in the game (engine.js calls these)
/** @param {import('./engine.js').Game} g @param {any[]} avatars (one per seat) */
export function setupVanguard(g, avatars) {
  if (g.rules < VANGUARD_RULES || !Array.isArray(avatars)) return;
  g.players.forEach((p, i) => {
    const c = avatars[i];
    if (!c) return;
    const o = g.mk(avatarCard(c), p);
    o.zone = 'command';
    o.avatar54 = true;
    p.vanguard54 = o;
    // 902.4, 902.5, 902.5b
    p.life += o.card.life;
    p.handSize54 = Math.max(0, BASE_HAND + o.card.hand);
    p.maxHand54 = Math.max(0, BASE_HAND + o.card.hand);
  });
  g.vg54 = g.players.some(p => p.vanguard54);
}
const sign = n => (n < 0 ? `−${-n}` : `+${n}`);
/** @param {import('./engine.js').Game} g */
export function vanguardStartLog(g) {
  if (!g.vg54) return;
  for (const p of g.players) {
    const o = p.vanguard54;
    if (!o) continue;
    g.log(`Vanguard: ${g.pn(p)} plays ${g.cn(o)} (hand ${sign(o.card.hand)}, life ${sign(o.card.life)}): ${p.life} life, a hand of ${p.handSize54}`, { rule: '902.4', kind: 'turn', p: p.idx });
  }
}
/** The avatars that watch events, for the trigger scans (triggers.js fire) @param {import('./engine.js').Game} g */
export const avatarsOf = g => (g.vg54 ? g.alive().filter(q => q.vanguard54).map(q => q.vanguard54) : []);
/** Its avatar, while the Vanguard hooks are on @param {import('./engine.js').Game} g @param {any} p */
export const avatarOf = (g, p) => (g.vg54 ? p?.vanguard54 || null : null);
/** A short line for an avatar picker @param {any} c */
export const avatarLabel = c => `${c.name} (hand ${sign(c.hand)}, life ${sign(c.life)})`;
/** @param {any} c */
export const avatarTitle = c => esc(`${c.name}: hand ${sign(c.hand)}, life ${sign(c.life)}. ${c.text}`);
