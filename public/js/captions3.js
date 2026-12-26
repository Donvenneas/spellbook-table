// Captions for sounds (FX-ROADMAP items 3972 and 3973): what a sound means, in words, and where on the table it came
// from. They show with the sound off too. Screen readers have the game's own live text, so these are hidden from them.
import { esc } from './util.js';

/** Sounds that tell you something, in words. @type {Record<string, string>} */
export const CAPTIONS = {
  yourTurn: 'Chime: your turn', priority: 'Chime: your decision', lowTime: 'Ticking: little time left', win: 'Fanfare: the game is won', loss: 'Low bells: the game is lost', combo: 'Rising choir: a combo', elimination: 'A player falls', firework: 'Fireworks',
  counter: 'A spell breaks apart: countered', removal: 'Something is destroyed', death: 'A creature dies', shatter: 'Something shatters', exile: 'Something is exiled', combat: 'Horns: combat begins', strike: 'A creature strikes', clash: 'Steel on steel: a block', damage: 'A player is hit', heal: 'Life gained',
  spellW: 'A white spell', spellU: 'A blue spell', spellB: 'A black spell', spellR: 'A red spell', spellG: 'A green spell', spellC: 'A colorless spell', trigger: 'An ability triggers', ability: 'An ability is used', slam: 'Something heavy lands', quake: 'Rumbling: the whole table shakes', portal: 'A portal opens',
  draw: 'A card is drawn', discard: 'A card is discarded', shuffle: 'A library is shuffled', dice: 'Dice roll', politics: 'A deal is offered', barrier: 'A shield goes up', thunder: 'Thunder',
};
/** The rest: movement, hands on cards, menus and the place's own air. */
export const UNSAID = 'whoosh whooshBig flip tap thud landCard conjure cast roar growl choir surge ghost undead servo wave vines wings skitter steel fire ice beam tendril tick hover phase select inspect splash bird gust rustle rumble ember crack chime hum whisper toll drip shore land click'.split(' ');

/** Where a sound came from, or '' when it has no place. @param {{ pan?: number, far?: number }} [o] */
export function placeOf(o = {}) {
  if (o.pan == null) return '';
  const side = o.pan < -0.22 ? 'left' : o.pan > 0.22 ? 'right' : 'middle', far = o.far == null ? '' : o.far > 0.38 ? 'far ' : o.far < 0.16 ? 'near ' : '';
  return far + side;
}
/** The lines on screen: the same sound again counts up in place of a new line. */
export class Captions {
  /** @param {number} [most] @param {number} [stay] seconds */
  constructor(most = 3, stay = 2.6) { this.most = most; this.stay = stay; /** @type {{ name: string, text: string, place: string, n: number, until: number }[]} */ this.lines = []; }
  /** @param {string} name @param {any} o @param {number} now seconds @returns {boolean} is there something new to show? */
  hear(name, o, now) {
    const text = CAPTIONS[name]; if (!text) return false; const place = placeOf(o), was = this.lines.find(l => l.name === name && l.until > now);
    if (was) { was.n++; was.until = now + this.stay; if (was.place !== place) was.place = ''; return true; }
    this.lines.push({ name, text, place, n: 1, until: now + this.stay }); if (this.lines.length > this.most) this.lines.shift(); return true;
  }
  /** @param {number} now */
  clear(now) { const n = this.lines.length; this.lines = this.lines.filter(l => l.until > now); return this.lines.length !== n; }
  html() { return this.lines.map(l => `<div>${esc(l.text)}${l.n > 1 ? ` ×${l.n}` : ''}${l.place ? ` <span>${esc(l.place)}</span>` : ''}</div>`).join(''); }
}
/** Puts captions on the page, or takes them off. @param {{ heard: ((name: string, o: any) => void) | null }} sfx @param {boolean} on */
export function showCaptions(sfx, on) {
  let el = document.getElementById('captions3');
  if (!on) { sfx.heard = null; el?.remove(); return; }
  if (sfx.heard) return;
  if (!el) { el = document.createElement('div'); el.id = 'captions3'; el.className = 'captions3'; el.setAttribute('aria-hidden', 'true'); document.body.append(el); }
  const box = el, c = new Captions(), draw = () => { box.innerHTML = c.html(); }; let timer = 0;
  const tidy = () => { if (c.clear(performance.now() / 1000)) draw(); timer = c.lines.length ? setTimeout(tidy, 300) : 0; };
  sfx.heard = (name, o) => { if (!c.hear(name, o, performance.now() / 1000)) return; draw(); if (!timer) timer = /** @type {any} */ (setTimeout(tidy, 300)); };
}
