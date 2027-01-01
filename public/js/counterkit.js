// Counters as objects (item 2724): which counters a permanent, a card or a player has, and the physical thing that stands
// for each kind: dice for +1/+1, -1/-1 and loyalty, an hourglass for time, a drop for poison, a scroll for lore and so on.
// Every kind printed on a card has a body (its outline), a color and an engraved sign of its own, listed in KINDS; a kind
// that is not on the list gets a body and color from its name and its first letters as the sign. One outline serves both
// tables: the page draws it as SVG (counterSvg), the 3D table presses it into a solid (counters3.js).
// All drawings are our own. Nothing here changes a game: it only reads one.
import { esc } from './util.js';

/** @typedef {{ kind: string, n: number }} Ctr */
/** @typedef {{ body: string, color: string, sign: string, letters?: string }} Look */

// ---------- colors: the face, and the rim round it
export const COLORS = /** @type {Record<string, [string, string]>} */ ({
  red: ['#c23a35', '#6b1512'], crimson: ['#8e1f3a', '#470a1a'], orange: ['#d9722a', '#6f3209'], amber: ['#e0a02c', '#73490a'], gold: ['#d8b045', '#6e5212'],
  yellow: ['#e8d04c', '#77650f'], lime: ['#8fbf3a', '#3f5a10'], green: ['#2f9a57', '#0f4a26'], teal: ['#239a94', '#0b4a48'], cyan: ['#57c4dc', '#175c6e'],
  sky: ['#5a9be0', '#1d4373'], blue: ['#3560c0', '#122a63'], indigo: ['#4a43b0', '#1e1a5c'], violet: ['#8450c4', '#3c1c66'], magenta: ['#b8429c', '#58164a'],
  pink: ['#e08aa8', '#7a3450'], brown: ['#8a5a34', '#412610'], bronze: ['#b0763c', '#523110'], steel: ['#8c9bb0', '#3a4658'], silver: ['#c3cad4', '#5b6472'],
  bone: ['#ddd2b4', '#756945'], black: ['#34313d', '#8d86a0'], ash: ['#6d6a72', '#2c2a30'], white: ['#efece2', '#8d8772'],
});

// ---------- bodies: outlines in a box of 24 by 24, seen whole from the middle (so a solid can be made of them)
const ring = (/** @type {number} */ n, /** @type {(i: number) => number} */ r, turn = -Math.PI / 2) => Array.from({ length: n }, (_, i) => { const a = turn + i / n * Math.PI * 2; return `${i ? 'L' : 'M'}${(12 + Math.cos(a) * r(i)).toFixed(2)} ${(12 + Math.sin(a) * r(i)).toFixed(2)}`; }).join('') + 'Z';
export const BODIES = /** @type {Record<string, string>} */ ({
  coin: 'M12 1C18.1 1 23 5.9 23 12C23 18.1 18.1 23 12 23C5.9 23 1 18.1 1 12C1 5.9 5.9 1 12 1Z',
  hex: ring(6, () => 11.6),
  oct: ring(8, () => 11.5, -Math.PI / 8 * 3),
  star: ring(10, i => (i % 2 ? 7.2 : 11.9)),
  burst: ring(24, i => (i % 2 ? 9.4 : 11.9)),
  gear: ring(32, i => (i % 4 < 2 ? 11.8 : 9.6), -Math.PI / 2 - Math.PI / 32),
  shield: 'M12 1L21.5 4C21.5 13 19 19 12 23C5 19 2.5 13 2.5 4Z',
  glass: 'M3.5 1.5L20.5 1.5L20.5 4.5C20.5 8.5 16.5 10 16.5 12C16.5 14 20.5 15.5 20.5 19.5L20.5 22.5L3.5 22.5L3.5 19.5C3.5 15.5 7.5 14 7.5 12C7.5 10 3.5 8.5 3.5 4.5Z',
  drop: 'M12 .8C15 6 20.5 10 20.5 15C20.5 19.8 16.8 23.2 12 23.2C7.2 23.2 3.5 19.8 3.5 15C3.5 10 9 6 12 .8Z',
  flame: 'M13 .8C14 5 20 8.5 20.5 14.5C20.8 19.8 16.8 23.2 12 23.2C7.2 23.2 3.2 19.8 3.5 14.5C3.7 11 5 9.5 5.5 6C8 7 9 7.6 10.5 8.5C12 6 12.6 4 13 .8Z',
  heart: 'M12 5.5C13.5 1.6 23 1 23 9C23 14.5 17 18.8 12 23C7 18.8 1 14.5 1 9C1 1 10.5 1.6 12 5.5Z',
  leaf: 'M12 .8C19 4 22 9 20.8 14.5C19.5 20 15 22 12 23.2C9 22 4.5 20 3.2 14.5C2 9 5 4 12 .8Z',
  gem: 'M6 2.5L18 2.5L23 9L12 22.8L1 9Z',
  crystal: 'M12 .8L18.8 6.5L18 18.5L12 23.2L6 18.5L5.2 6.5Z',
  egg: 'M12 1C17 1 20.8 8 20.8 14C20.8 19.5 17 23 12 23C7 23 3.2 19.5 3.2 14C3.2 8 7 1 12 1Z',
  tile: 'M5 2L19 2Q22 2 22 5L22 19Q22 22 19 22L5 22Q2 22 2 19L2 5Q2 2 5 2Z',
  page: 'M4 1.5L15.5 1.5L20.5 6.5L20.5 22.5L4 22.5Z',
  book: 'M1.5 4.5L10.5 3L12 4.5L13.5 3L22.5 4.5L22.5 20.8L13.5 19.6L12 21L10.5 19.6L1.5 20.8Z',
  tomb: 'M3.5 22.5L3.5 10C3.5 4.5 7 1.5 12 1.5C17 1.5 20.5 4.5 20.5 10L20.5 22.5Z',
  skull: 'M12 1.2C18 1.2 22.4 5.5 22.4 10.5C22.4 13.5 21 15.8 18.6 17.2L18 22.8L6 22.8L5.4 17.2C3 15.8 1.6 13.5 1.6 10.5C1.6 5.5 6 1.2 12 1.2Z',
  brick: 'M1.2 5L22.8 5L22.8 19L1.2 19Z',
  crown: 'M1.5 5L7.8 8.4L12 1.8L16.2 8.4L22.5 5L20.8 21L3.2 21Z',
  cloud: 'M6 20.5C2.5 20.5 .8 18 .8 15.5C.8 13 2.5 11 5 10.6C5.2 6.5 8.5 3.8 12 3.8C15.5 3.8 18.5 6.2 19 9.8C21.5 10.3 23.2 12.5 23.2 15.2C23.2 18.5 21 20.5 18 20.5Z',
  bottle: 'M9 .8L15 .8L15 6.8C19 8.8 20.8 12 20.8 16C20.8 20.5 18 23.2 12 23.2C6 23.2 3.2 20.5 3.2 16C3.2 12 5 8.8 9 6.8Z',
});
/** How far down the middle of a body's face lies (a drop is heavier below), and how large its sign may be. */
const SEAT = /** @type {Record<string, [number, number]>} */ ({ drop: [14, 0.62], flame: [14.6, 0.6], heart: [10.6, 0.66], shield: [10.6, 0.7], star: [12.4, 0.56], gem: [9.8, 0.62], egg: [13, 0.68], crown: [14.4, 0.58], bottle: [15.2, 0.6], cloud: [13.6, 0.6], skull: [10.4, 0.68], glass: [12, 0.52], burst: [12, 0.66], gear: [12, 0.66], brick: [12, 0.62], crystal: [12, 0.6], page: [12.8, 0.68], tomb: [12.6, 0.7] });
export const seatOf = (/** @type {string} */ body) => SEAT[body] || [12, 0.72];

/** A body's outline as points, corners kept and curves cut in pieces. @param {string} body @returns {number[][]} */
export function outline(body, fine = 7) {
  const pts = /** @type {number[][]} */ ([]); let at = [0, 0];
  for (const [, c, args] of BODIES[body].matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const a = (args.match(/-?\d*\.?\d+/g) || []).map(Number);
    if (c === 'M' || c === 'L') { at = [a[0], a[1]]; pts.push(at); }
    if (c === 'Q' || c === 'C') {
      const p = c === 'Q' ? [at, [a[0], a[1]], [a[2], a[3]]] : [at, [a[0], a[1]], [a[2], a[3]], [a[4], a[5]]];
      for (let i = 1; i <= fine; i++) { // (de Casteljau: the curve's own halving)
        let q = p.map(x => [...x]); const t = i / fine;
        while (q.length > 1) q = q.slice(1).map((x, k) => [q[k][0] + (x[0] - q[k][0]) * t, q[k][1] + (x[1] - q[k][1]) * t]);
        pts.push(q[0]);
      }
      at = p[p.length - 1];
    }
  }
  return pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.02; });
}

// ---------- signs: drawings in a box of 24 by 24; one that starts with ~ is drawn as lines, the others filled
export const SIGNS = /** @type {Record<string, string>} */ ({
  bolt: 'M14 2L5 13.5H11L9 22L19 9.5H12.8Z',
  skull: 'M12 3C6.8 3 4 6.4 4 10.4C4 13.2 5.2 15 7.4 16.2V20.5H16.6V16.2C18.8 15 20 13.2 20 10.4C20 6.4 17.2 3 12 3ZM8.8 8.6A2.2 2.2 0 1 1 8.8 13A2.2 2.2 0 1 1 8.8 8.6ZM15.2 8.6A2.2 2.2 0 1 1 15.2 13A2.2 2.2 0 1 1 15.2 8.6Z',
  swirl: '~M12.5 12.5C11 11 13.5 9 15.2 11C17.4 14 13.500 17.200 10 15.700C5.800 13.600 6.600 6.800 12 5.600C18 4.500 21.500 10 20 15',
  cross: 'M9.5 3H14.5V9.500H21V14.500H14.500V21H9.500V14.500H3V9.500H9.500Z',
  x: '~M5.500 5.500L18.500 18.500M18.500 5.500L5.500 18.500',
  sword: 'M12 1.500L14.500 5V14H18V16.500H13.500V22H10.500V16.500H6V14H9.500V5Z',
  swords: '~M4 4L18 18M20 4L6 18M14.500 20.500L20.500 14.500M3.500 14.500L9.500 20.500',
  trefoil: 'M12 9.800A2.200 2.200 0 1 1 12 14.200A2.200 2.200 0 1 1 12 9.800ZM8.200 5.200A9.500 9.500 0 0 1 15.800 5.200L13.800 8.800A4 4 0 0 0 10.200 8.800ZM21 13.500A9.500 9.500 0 0 1 17.200 20L15.200 16.500A4 4 0 0 0 17 13.500ZM3 13.500A9.500 9.500 0 0 0 6.800 20L8.800 16.500A4 4 0 0 1 7 13.500Z',
  star: 'M12 2L14.900 8.600L22 9.300L16.600 14L18.200 21L12 17.300L5.800 21L7.400 14L2 9.300L9.100 8.600Z',
  drop: 'M12 2.500C14.500 7 18.500 10.500 18.500 14.800C18.500 18.700 15.600 21.500 12 21.500C8.400 21.500 5.500 18.700 5.500 14.800C5.500 10.500 9.500 7 12 2.500Z',
  flame: 'M13.500 2C14 7 19 9 19 15C19 19 16 22 12 22C8 22 5 19 5 15C5 11.500 7 10 7.500 7C9 8 9.800 9 10 10.500C12 8.500 13.500 5.500 13.500 2ZM12 13C10.500 15 9.500 16 9.500 17.500C9.500 19 10.500 20 12 20C13.500 20 14.500 19 14.500 17.500C14.500 16 13.500 15 12 13Z',
  heart: 'M12 21C5 15.500 2.500 12 2.500 8.500C2.500 3 9.500 2 12 7C14.500 2 21.500 3 21.500 8.500C21.500 12 19 15.500 12 21Z',
  leaf: 'M20 3C9 3 4 8 4.500 15.500L3 20.500L5 21.500L6.500 18C15 19 20 14 20 3ZM16.500 6.500C12 9 9 12 7 16C8 11 11 8 16.500 6.500Z',
  eye: 'M12 5C17 5 20.500 8.500 22.500 12C20.500 15.500 17 19 12 19C7 19 3.500 15.500 1.500 12C3.500 8.500 7 5 12 5ZM12 8A4 4 0 1 0 12 16A4 4 0 1 0 12 8ZM12 10.200A1.800 1.800 0 1 1 12 13.800A1.800 1.800 0 1 1 12 10.200Z',
  book: 'M2 5C6 4 9.500 4.500 11 6V20C9.500 18.500 6 18 2 19ZM22 5C18 4 14.500 4.500 13 6V20C14.500 18.500 18 18 22 19Z',
  lines: '~M5 6H19M5 10.500H19M5 15H19M5 19.500H13',
  feather: '~M4 21L13 11M20 3C11 3 7 8 6.500 17.500C15 17 20.500 13 20 3Z',
  egg: 'M12 2C16 2 19 8 19 13.500C19 18.500 16 22 12 22C8 22 5 18.500 5 13.500C5 8 8 2 12 2ZM7 12L10 14.500L12 11.500L14 14.500L17 12V14L14 17L12 14L10 17L7 14Z',
  moon: 'M15 2.500A9.500 9.500 0 1 0 21.500 15A8 8 0 0 1 15 2.500Z',
  sun: 'M12 7A5 5 0 1 1 12 17A5 5 0 1 1 12 7ZM10.800 1.500H13.200V5H10.800ZM10.800 19H13.200V22.500H10.800ZM1.500 10.800H5V13.200H1.500ZM19 10.800H22.500V13.200H19ZM3.700 5.400L5.400 3.700L7.900 6.200L6.200 7.900ZM16.100 17.800L17.800 16.100L20.300 18.600L18.600 20.300ZM18.600 3.700L20.300 5.400L17.800 7.900L16.100 6.200ZM6.200 16.100L7.900 17.800L5.400 20.300L3.700 18.600Z',
  snow: '~M12 2.500V21.500M3.800 7.200L20.200 16.800M20.200 7.200L3.800 16.800M9 3.500L12 6L15 3.500M9 20.500L12 18L15 20.500',
  wave: '~M2 9C5 5 8 5 11 9C14 13 18 13 22 8M2 16.500C5 12.500 8 12.500 11 16.500C14 20.500 18 20.500 22 15.500',
  clock: '~M12 3A9 9 0 1 1 12 21A9 9 0 1 1 12 3ZM12 7V12.500L15.500 15',
  sand: 'M5 2H19V5C19 9 14 10 14 12C14 14 19 15 19 19V22H5V19C5 15 10 14 10 12C10 10 5 9 5 5Z',
  coin: '~M12 3A9 9 0 1 1 12 21A9 9 0 1 1 12 3ZM12 8A4 4 0 1 1 12 16A4 4 0 1 1 12 8Z',
  coins: 'M9 3A6 6 0 1 1 9 15A6 6 0 1 1 9 3ZM17.200 9.500A6 6 0 1 1 9.500 17.200A8.500 8.500 0 0 0 17.200 9.500Z',
  key: 'M7.500 6.500A5.500 5.500 0 0 1 12.800 10.500H22V14H20V17.500H16.500V14H12.800A5.500 5.500 0 1 1 7.500 6.500ZM7 10A2 2 0 1 0 7 14A2 2 0 1 0 7 10Z',
  cog: '~M12 8.500A3.500 3.500 0 1 1 12 15.500A3.500 3.500 0 1 1 12 8.500ZM12 2.500V6M12 18V21.500M2.500 12H6M18 12H21.500M5.300 5.300L7.800 7.800M16.200 16.200L18.700 18.700M18.700 5.300L16.200 7.800M7.800 16.200L5.300 18.700',
  arrow: 'M21 3L19.500 11.500L16.800 8.800L7 18.500V21L4.500 19.500L3 17L5.500 17L15.200 7.200L12.500 4.500Z',
  up: 'M12 2.500L20.500 11.500H15.500V21.500H8.500V11.500H3.500Z',
  down: 'M12 21.500L3.500 12.500H8.500V2.500H15.500V12.500H20.500Z',
  chevrons: '~M4 5L11 12L4 19M12.500 5L19.500 12L12.500 19',
  note: 'M9 3L20 1.500V16A3.500 3 0 1 1 17.500 13.200V6.500L11.500 7.300V18.500A3.500 3 0 1 1 9 15.700Z',
  crown: 'M2 6L7 10.500L12 3.500L17 10.500L22 6L20 19.500H4Z',
  paw: 'M12 11.500C15.500 11.500 18.500 15 18.500 18C18.500 21.500 14.500 21 12 20C9.500 21 5.500 21.500 5.500 18C5.500 15 8.500 11.500 12 11.500ZM4.500 8.500A2 2.500 0 1 1 4.500 13.500A2 2.500 0 1 1 4.500 8.500ZM19.500 8.500A2 2.500 0 1 1 19.500 13.500A2 2.500 0 1 1 19.500 8.500ZM9 3.500A2 2.700 0 1 1 9 9A2 2.700 0 1 1 9 3.500ZM15 3.500A2 2.700 0 1 1 15 9A2 2.700 0 1 1 15 3.500Z',
  shroom: 'M12 2.500C18 2.500 22 7 22 12.500H2C2 7 6 2.500 12 2.500ZM9 14.500H15L16 21.500H8Z',
  bone: 'M7.500 3A3 3 0 0 1 9.500 7.500L16.500 14.500A3 3 0 1 1 18.500 18.500A3 3 0 1 1 14.500 16.500L7.500 9.500A3 3 0 1 1 5.500 5.500A3 3 0 0 1 7.500 3Z',
  fangs: 'M3 4H21C21 8 20 10 18.500 10C18 15 17 19 16 21C14.500 18 13.500 14 13.500 10H10.500C10.500 14 9.500 18 8 21C7 19 6 15 5.500 10C4 10 3 8 3 4Z',
  wing: 'M2 6C9 7 11 3 21.500 3.500C21 7 19.500 8.500 17.500 9.500C18.500 9.700 19 9.800 19.500 9.800C18 13 16 13.800 14 14C14.500 14.500 15 14.700 15.500 14.800C12 19.500 4 19 2 6Z',
  hoof: 'M4 21V11C4 5.500 7.500 2.500 11 2.500V13L9 21ZM20 21V11C20 5.500 16.500 2.500 13 2.500V13L15 21Z',
  target: '~M12 4A8 8 0 1 1 12 20A8 8 0 1 1 12 4ZM12 1.500V8M12 16V22.500M1.500 12H8M16 12H22.500',
  link: '~M10 14A4.500 4.500 0 0 1 10 7.500L13 4.700A4.500 4.500 0 0 1 19.300 11L17.500 12.800M14 10A4.500 4.500 0 0 1 14 16.500L11 19.300A4.500 4.500 0 0 1 4.700 13L6.500 11.200',
  lock: 'M6.500 10V7.500A5.500 5.500 0 0 1 17.500 7.500V10H20V21.500H4V10ZM9.500 10H14.500V7.500A2.500 2.500 0 0 0 9.500 7.500ZM10.800 14V18H13.200V14Z',
  hammer: 'M4 3H16L20 7.500H14V10H11.500V22H8V10H4Z',
  pick: '~M3 9C8 3 16 3 21 9M12 5V22',
  brick: 'M2 5H11V10.500H2ZM13 5H22V10.500H13ZM2 12.500H6V18.500H2ZM8 12.500H16V18.500H8ZM18 12.500H22V18.500H18Z',
  tower: 'M5 2.500H8V5H10.500V2.500H13.500V5H16V2.500H19V9L17 11V21.500H14V17A2 2 0 0 0 10 17V21.500H7V11L5 9Z',
  flag: 'M4.500 2H7V3.500C11 1.500 14 6 20.500 3.500V13.500C14 16 11 11.500 7 13.500V22H4.500Z',
  hand: 'M6 11V5.500A1.500 1.500 0 0 1 9 5.500V10H9.500V3.500A1.500 1.500 0 0 1 12.500 3.500V10H13V4.500A1.500 1.500 0 0 1 16 4.500V11H16.500V7.500A1.500 1.500 0 0 1 19.500 7.500V15C19.500 19.500 17 22 13 22C8.500 22 6 18.500 3.500 13.500A1.500 1.500 0 0 1 6 11Z',
  bell: 'M12 2A2 2 0 0 1 14 4C17.500 5 18.500 8 18.500 11C18.500 15 19.500 16 21 17.500V19H3V17.500C4.500 16 5.500 15 5.500 11C5.500 8 6.500 5 10 4A2 2 0 0 1 12 2ZM9.500 20H14.500A2.500 2.500 0 0 1 9.500 20Z',
  mask: 'M3 4C8 6 16 6 21 4C21.500 13 18 20.500 12 22C6 20.500 2.500 13 3 4ZM6.500 9.500C7 12 9.500 12.500 10.500 11ZM17.500 9.500C17 12 14.500 12.500 13.500 11ZM8.500 15.500C10.500 18 13.500 18 15.500 15.500Z',
  web: '~M12 2V22M3 7L21 17M21 7L3 17M12 6L17 9V15L12 18L7 15V9Z',
  fish: 'M2 12C6 6 12 5.500 16 10L21.500 6C20.500 10 20.500 14 21.500 18L16 14C12 18.500 6 18 2 12ZM6.500 10A1.200 1.200 0 1 0 6.500 12.400A1.200 1.200 0 1 0 6.500 10Z',
  hook: '~M14 2.500V15A5 5 0 0 1 4 15V12L7 14.500M14 2.500H17',
  vial: 'M8 2H16V4.500H15V9L20 18.500C21 21 19.500 22 18 22H6C4.500 22 3 21 4 18.500L9 9V4.500H8ZM10.800 10L8 15H16L13.200 10V4.500H10.800Z',
  cube: 'M12 2L21 6.500L12 11L3 6.500ZM2.500 8.500L11 12.800V22L2.500 17.500ZM21.500 8.500L13 12.800V22L21.500 17.500Z',
  gem: 'M7 3H17L22 9.500L12 21.500L2 9.500ZM7.500 9.500L12 17L16.500 9.500Z',
  ring: 'M9 2.500H15L17 5.500L14.500 8A7 7 0 1 1 9.500 8L7 5.500ZM12 10.500A4.500 4.500 0 1 0 12 19.500A4.500 4.500 0 1 0 12 10.500Z',
  brain: '~M12 4.500V20M12 6C10 2.500 5.500 4 6 8C2.500 9 3 14 6 15C6 19.500 11 20.500 12 17.500M12 6C14 2.500 18.500 4 18 8C21.500 9 21 14 18 15C18 19.500 13 20.500 12 17.500',
  cell: '~M12 3C18 3 21 7 21 12C21 17.500 17 21 12 21C6 21 3 17 3 12C3 6.500 7 3 12 3ZM10 9.500A2.500 2.500 0 1 1 10 14.500A2.500 2.500 0 1 1 10 9.500ZM16 15.500H16.200M15.500 7.500H15.700',
  dots: 'M7 4.500A2.500 2.500 0 1 1 7 9.500A2.500 2.500 0 1 1 7 4.500ZM17 4.500A2.500 2.500 0 1 1 17 9.500A2.500 2.500 0 1 1 17 4.500ZM7 14.500A2.500 2.500 0 1 1 7 19.500A2.500 2.500 0 1 1 7 14.500ZM17 14.500A2.500 2.500 0 1 1 17 19.500A2.500 2.500 0 1 1 17 14.500Z',
  tree: 'M12 1.500L18.500 10H15.500L20.500 17H13.800V22.500H10.200V17H3.500L8.500 10H5.500Z',
  flower: 'M12 9A3 3 0 1 1 12 15A3 3 0 1 1 12 9ZM12 1.500A3.500 3.500 0 0 1 14 7.500H10A3.500 3.500 0 0 1 12 1.500ZM12 22.500A3.500 3.500 0 0 0 14 16.500H10A3.500 3.500 0 0 0 12 22.500ZM1.500 12A3.500 3.500 0 0 0 7.500 14V10A3.500 3.500 0 0 0 1.500 12ZM22.500 12A3.500 3.500 0 0 1 16.500 14V10A3.500 3.500 0 0 1 22.500 12Z',
  wheel: '~M12 3A9 9 0 1 1 12 21A9 9 0 1 1 12 3ZM12 3V21M3 12H21M5.600 5.600L18.400 18.400M18.400 5.600L5.600 18.400',
  ship: 'M11 2V15H4C5 9.500 7.500 5 11 2ZM13 5C17 7.500 19 11 19.500 15H13ZM2 17H22C20.500 20.500 18.500 22 16 22H8C5.500 22 3.500 20.500 2 17Z',
  scales: '~M12 3V21M7 21H17M4 6.500H20M4 6.500L1.500 14H6.500ZM20 6.500L17.500 14H22.500Z',
  candle: 'M12 1.500C14 4 15 5.500 15 7A3 3 0 0 1 9 7C9 5.500 10 4 12 1.500ZM8.500 11.500H15.500V19H19V22H5V19H8.500Z',
  crack: '~M13 2L9 8.500L14.500 12L8.500 16L12 22M9 8.500L4 7M14.500 12L20 10.500M8.500 16L4.500 18.500',
  pin: 'M12 1.500A5 5 0 0 1 13.500 11.200L12 22.500L10.500 11.200A5 5 0 0 1 12 1.500Z',
  wind: '~M2 8.500H14A3 3 0 1 0 11 5.500M2 12.500H19A3 3 0 1 1 16 15.500M2 16.500H10A2.500 2.500 0 1 1 7.500 19',
  cloud: 'M6.500 19.500A5 5 0 0 1 6 9.500A6.500 6.500 0 0 1 18.500 10A4.800 4.800 0 0 1 18 19.500Z',
  rope: '~M5 20C5 14 19 16 19 10C19 4 7 4 7 9C7 13 14 13 14 9.500',
  jaws: 'M2 12C2 6 6.500 3 12 3C17.500 3 22 6 22 12L19 9L17 13L14.500 9L12 13L9.500 9L7 13L5 9ZM3 15L5.500 18L8 14.500L10.500 18.500L12 15L13.500 18.500L16 14.500L18.500 18L21 15C20 19 16.500 21.500 12 21.500C7.500 21.500 4 19 3 15Z',
  camera: 'M8 4H16L17.500 7H22V20H2V7H6.500ZM12 9A4.500 4.500 0 1 0 12 18A4.500 4.500 0 1 0 12 9ZM12 11.300A2.200 2.200 0 1 1 12 15.700A2.200 2.200 0 1 1 12 11.300Z',
  letter: 'M2 5H22L12 13ZM2 8L12 16L22 8V19H2Z',
  quill: 'M21 2C10 3 6 9 6 15.500L3 21.500L5 22L7.500 17.500C15 17 19 11 21 2Z',
  person: 'M12 2.500A4.300 4.300 0 1 1 12 11.100A4.300 4.300 0 1 1 12 2.500ZM3.500 21.500C3.500 15.500 7 13 12 13C17 13 20.500 15.500 20.500 21.500Z',
  people: 'M8 5A3.500 3.500 0 1 1 8 12A3.500 3.500 0 1 1 8 5ZM16.500 5A3.500 3.500 0 1 1 16.500 12A3.500 3.500 0 1 1 16.500 5ZM1.500 20C1.500 15.500 4 13.500 8 13.500C11 13.500 12 15 12.200 15.500C12.500 15 13.500 13.500 16.500 13.500C20 13.500 22.500 15.500 22.500 20Z',
  cup: 'M6 2.500H18V4H22C22 9 20 11.500 16.500 12C15.500 13.800 14.500 14.500 13.500 15V18.500H17V21.500H7V18.500H10.500V15C9.500 14.500 8.500 13.800 7.500 12C4 11.500 2 9 2 4H6Z',
  loop: '~M12 12C9 7 3 7 3 12C3 17 9 17 12 12C15 7 21 7 21 12C21 17 15 17 12 12Z',
  what: '~M7 8A5 5 0 1 1 13.500 12.700C12.300 13.200 12 14 12 15.500M12 20V20.200',
  shout: '~M12 3.500V14M12 19.500V20',
  rays: 'M9 14A3 3 0 0 1 15 14ZM11 2H13V9H11ZM2.500 7L4 5.500L8.500 10L7 11.500ZM21.500 7L20 5.500L15.500 10L17 11.500ZM2 16H22V18.500H2ZM5 20H19V22H5Z',
  claws: 'M5 2.500C9 8 9.500 15 6.500 21.500C5.500 15 5 9 3 5ZM12.500 2.500C16 8 16.500 15 13.500 21.500C12.500 15 12 9 10 5ZM19.500 2.500C22.500 8 23 14 20.500 20C19.500 14 19 9 17 5Z',
  anvil: 'M2 6H7V4.500H21V9.500C17 9.500 15.500 11.500 15.500 14.500C16 16.500 18 17 19 17.500V20.500H7V17.500C8 17 10 16.500 10.500 14.500C10.500 11 6 11.500 2 6Z',
  chalice: 'M5 2.500H19C19 9.500 17 12.500 13.500 13.500V18H17.500V21.500H6.500V18H10.500V13.500C7 12.500 5 9.500 5 2.500ZM8 5C8.300 8 9.500 10 12 10.500C14.500 10 15.700 8 16 5Z',
  hexagon: '~M12 2.800L20 7.400V16.600L12 21.200L4 16.600V7.400ZM12 8L15.500 10V14L12 16L8.500 14V10Z',
  bow: '~M5 2.500C15 4 20 9 21.500 19M5 2.500L21.500 19M3 21L15.500 8.500M3 21V16.500M3 21H7.500',
  half: 'M12 2A10 10 0 1 1 12 22A10 10 0 1 1 12 2ZM12 4.500V19.500A7.500 7.500 0 0 0 12 4.500Z',
  axe: 'M10.500 2H13V4C16 3 19 3.500 21 6C20 10 17 13 13 13V22H10.500Z',
  spear: '~M4 20L15 9M21 3L13.500 6.500L17.500 10.500Z',
  bug: '~M12 7C15 7 17 10 17 13.500C17 17.500 15 20.500 12 20.500C9 20.500 7 17.500 7 13.500C7 10 9 7 12 7ZM12 7V20.500M9 7.500L7 3.500M15 7.500L17 3.500M7 12L3 10M7 16L3 18.500M17 12L21 10M17 16L21 18.500',
  worm: '~M3 18C3 12 9 12 9 16C9 21 15.500 21 15.500 14.500C15.500 8 10 9 11 5.500C12 2.500 18 2.500 19.500 7',
  shell: '~M12 21L4 9C6 3.500 18 3.500 20 9ZM12 21L8.500 5.700M12 21L15.500 5.700M12 21V5',
  mouth: 'M2 11C6 6 9 6 12 8C15 6 18 6 22 11C19 17 15.500 19 12 19C8.500 19 5 17 2 11ZM5.500 11.300C9 12.500 15 12.500 18.500 11.300C15 9.800 9 9.800 5.500 11.300Z',
  bread: 'M2.500 9.500C2.500 5.500 7 4 12 4C17 4 21.500 5.500 21.500 9.500C21.500 11.500 20 12.500 19 12.500V20H5V12.500C4 12.500 2.500 11.500 2.500 9.500Z',
  pot: 'M6 3H18V6H20.500V9H19.500C20.500 15 19.500 21.500 12 21.500C4.500 21.500 3.500 15 4.500 9H3.500V6H6Z',
  bag: 'M8.500 2H15.500L14 6C19 8 21 13 21 16.500C21 20.500 18.500 22 12 22C5.500 22 3 20.500 3 16.500C3 13 5 8 10 6Z',
  magnet: 'M3 3H9V12A3 3 0 0 0 15 12V3H21V12A9 9 0 0 1 3 12ZM4.800 6.500H7.200V4.500H4.800ZM16.800 6.500H19.200V4.500H16.800Z',
  bars: 'M3 2.500H21V5.500H19.500V18.500H21V21.500H3V18.500H4.500V5.500H3ZM7 5.500V18.500H9.500V5.500ZM11.500 5.500V18.500H13.500V5.500ZM15.500 5.500V18.500H17V5.500Z',
  puzzle: 'M3 7H8.500A2.700 2.700 0 1 1 13.500 7H18V11.500A2.700 2.700 0 1 1 18 16.500V21H3Z',
  scroll: 'M6 2.500H19A2.500 2.500 0 0 1 21.500 5V7.500H17.500V19A2.700 2.700 0 0 1 15 21.500H5A2.500 2.500 0 0 1 2.500 19V16.500H4.500V4.500A2 2 0 0 1 6 2.500ZM7 7V9H15V7ZM7 11V13H15V11Z',
  hill: 'M1.500 20.500L8.500 6L12.500 13L15.500 9L22.500 20.500Z',
  burst: 'M12 1L14 8L20 4L16 10L23 12L16 14L20 20L14 16L12 23L10 16L4 20L8 14L1 12L8 10L4 4L10 8Z',
  peace: '~M12 3A9 9 0 1 1 12 21A9 9 0 1 1 12 3ZM12 3V21M12 12L5.600 18.400M12 12L18.400 18.400',
  shoe: 'M3 5H9.500C10 9 13 11 17 12C20.500 13 22 14.500 22 17.500H3ZM3 19H22V21H3Z',
  gavel: 'M9.500 2.500L18 11L15.500 13.500L13.500 11.500L5.500 19.500L3 17L11 9L7 5ZM12 18.500H21.500V21.500H12Z',
  zzz: '~M4 4H11L4 12H11M13 11H20L13 20H20',
  net: '~M4 4H20V20H4ZM4 9.300H20M4 14.700H20M9.300 4V20M14.700 4V20',
  pause: 'M6 3.500H10.500V20.500H6ZM13.500 3.500H18V20.500H13.500Z',
  play: 'M5.500 2.500L20.500 12L5.500 21.500Z',
  rec: 'M12 4.500A7.500 7.500 0 1 1 12 19.500A7.500 7.500 0 1 1 12 4.500Z',
  bat: 'M12 8L14 5.500V8.500C17 6 20 6 23 7C21 9 21 12 20.500 14.500C18.500 13 16.500 13.500 15 15.500C14 15.500 13 17 12 19C11 17 10 15.500 9 15.500C7.500 13.500 5.500 13 3.500 14.500C3 12 3 9 1 7C4 6 7 6 10 8.500V5.500Z',
  dna: '~M7 2.500C7 9 17 9 17 14.500C17 18 14 20 12 21.500M17 2.500C17 9 7 9 7 14.500C7 18 10 20 12 21.500M8.500 5H15.500M8 16.500H16',
  grid: 'M3 3H11V11H3ZM13 3H21V11H13ZM3 13H11V21H3ZM13 13H21V21H13Z',
  wand: '~M3.500 20.500L13 11M17 2.500V8.500M14 5.500H20M20 12V16M18 14H22M8 3V7M6 5H10',
});

// ---------- every kind printed on a card: kind | body color sign
const LIST = `
+1/+1|d6 green -
-1/-1|d6 black -
loyalty|d20 indigo -
charge|gem sky bolt
time|glass amber clock
stun|burst yellow swirl
poison|drop lime skull
oil|drop black cog
shield|shield steel cross
finality|tomb ash x
defense|shield bronze tower
rad|coin yellow trefoil
energy|hex amber bolt
experience|star violet up
lore|page bone scroll
quest|shield gold flag
ticket|tile orange star
level|star gold up
age|glass ash clock
fade|glass violet moon
spore|egg green shroom
storage|brick bronze cube
verse|page sky note
depletion|crystal brown down
ki|flame blue swirl
study|book blue eye
plan|page steel target
divinity|star white sun
flood|drop blue wave
soul|flame cyan person
page|page white lines
ice|crystal cyan snow
bounty|coin gold target
doom|skull black x
fuse|bottle red flame
flame|flame orange flame
brick|brick red brick
growth|leaf green tree
corpse|tomb brown bone
hour|glass gold sun
point|star red cross
blood|drop crimson drop
luck|leaf lime flower
pressure|gear steel bolt
slime|drop green dots
feather|leaf white feather
hit|burst red claws
egg|egg bone egg
fate|coin violet eye
infection|drop violet bug
plague|skull lime bug
tide|drop teal wave
hatchling|egg amber paw
omen|coin indigo star
wish|star sky star
fetch|coin brown paw
stash|bottle bronze coins
coin|coin gold coin
dream|cloud indigo moon
hone|tile steel sword
flying|tile sky wing
first strike|tile red sword
double strike|tile orange swords
deathtouch|tile black fangs
decayed|tile brown bone
exalted|tile yellow rays
haste|tile red chevrons
hexproof|tile teal hexagon
indestructible|tile silver anvil
lifelink|tile pink chalice
menace|tile crimson claws
reach|tile green bow
shadow|tile violet half
trample|tile lime hoof
vigilance|tile white eye
acorn|egg brown leaf
aegis|shield blue star
aim|coin red target
arrow|page brown arrow
arrowhead|gem ash arrow
art|page pink quill
awakening|leaf teal sun
bait|hex teal hook
bargle|egg teal mouth
blaze|flame red burst
blessing|heart gold rays
blight|leaf black skull
bloodline|heart crimson fangs
bloodstain|page crimson drop
book|book brown book
bore|gear brown pick
brain|egg pink brain
bribery|coin green bag
burden|coin ash ring
cage|brick ash bars
carrion|skull brown claws
cell|coin teal cell
chip|coin red dots
chorus|page violet note
collection|book gold grid
component|bottle violet cog
conqueror|crown red sword
contested|shield red swords
contract|page gold quill
control|gear indigo hand
corruption|heart black worm
credit|coin steel coins
croak|leaf green mouth
crystal|crystal violet gem
cube|brick sky cube
currency|coin bronze scales
curse|skull violet eye
day|burst gold sun
death|tomb black skull
deceit|coin magenta mask
delay|glass sky pause
descent|hex crimson down
despair|heart ash crack
devotion|heart yellow candle
discovery|star teal key
dread|cloud black skull
duty|shield indigo scales
echo|coin silver wave
elixir|bottle sky vial
ember|flame amber dots
enlightened|star yellow rays
eon|glass indigo loop
eruption|flame crimson hill
everything|star magenta loop
exposure|page ash camera
eyeball|coin white eye
eyestalk|coin crimson eye
feeding|heart red mouth
fellowship|shield green people
filibuster|book steel mouth
film|tile ash camera
fire|flame red flame
foreshadow|cloud violet eye
fungus|egg violet shroom
funk|burst magenta note
fury|flame crimson claws
gem|gem red gem
ghostform|cloud white mask
glass|crystal silver half
globe|coin sky cloud
glyph|hex violet what
gold|brick gold coin
gravy|bottle brown pot
hack|tile lime key
harmony|heart sky note
hatching|egg orange crack
healing|heart white cross
hole|coin black rec
hoofprint|coin brown hoof
hope|star white candle
hourglass|glass bone sand
hunger|heart orange bread
husk|leaf brown shell
impostor|coin violet mask
incarnation|flame white person
incubation|egg red clock
influence|crown violet eye
ingenuity|gear gold wand
ingredient|bottle green leaf
intel|page black key
intervention|hex white hand
invasion|star lime ship
invitation|page pink letter
isolation|hex steel bars
javelin|page bronze spear
judgment|tile gold gavel
kick|burst orange shoe
knickknack|gem magenta puzzle
knowledge|book violet brain
landmark|tomb bone flag
loot|bottle gold bag
magnet|tile crimson magnet
manabond|hex green link
manifestation|cloud cyan person
mannequin|egg silver person
matrix|hex cyan net
memory|crystal pink brain
midway|star orange wheel
mine|gear black burst
mining|gear amber pick
mire|drop brown worm
music|coin pink note
muster|flag-shield red people
necrodermis|skull steel cog
nest|leaf bronze egg
net|coin bronze net
night|coin indigo moon
odor|cloud lime wind
ore|gem bronze pick
pain|heart crimson pin
palliation|heart teal hand
paralyzation|burst cyan lock
pause|tile sky pause
peace|coin white peace
petal|leaf pink flower
petrification|tomb steel eye
phylactery|gem black skull
phyresis|drop ash cog
pin|heart steel pin
plot|page red x
polyp|egg pink tree
possession|cloud magenta hand
prey|heart brown paw
primeval|egg teal fangs
promotion|star silver chevrons
pupa|egg lime worm
rally|flag-shield gold bell
rebuilding|brick bronze hammer
recording|coin crimson rec
refine|gear silver gem
rejection|tile red hand
release|hex sky key
reprieve|glass green scales
resonance|coin cyan bell
rev|gear red play
revival|flame green up
ribbon|star pink cup
ritual|tomb crimson candle
rope|coin amber rope
rust|gear orange crack
saurian|egg green claws
scream|cloud ash shout
scroll|page amber scroll
shell|egg white shell
shoe|tile brown shoe
shred|page ash claws
shy|cloud pink eye
silver|coin silver moon
sin|heart violet x
skewer|flame bronze spear
sleep|cloud blue zzz
sleight|tile magenta hand
slumber|cloud teal zzz
soot|cloud ash flame
spell|star blue wand
spite|heart lime fangs
spooky|cloud violet bat
stall|tile orange pause
story|book green quill
strife|shield crimson axe
stroopwafel|coin amber net
style|star pink gem
supply|brick brown bag
suspect|page steel what
takeover|crown black flag
task|page green hammer
taste|bottle orange mouth
theft|coin ash hand
third-degree-burn|flame yellow crack
tower|tomb white tower
traffic|oct red chevrons
training|shield orange up
transformation|hex magenta dna
trap|gear bronze jaws
treasure|gem gold crown
unity|hex gold people
unlock|tile teal lock
valor|shield white sword
velocity|gear cyan chevrons
vitality|heart green up
void|oct black swirl
vortex|coin blue swirl
vow|heart indigo link
voyage|drop sky ship
wage|coin green coins
winch|gear steel rope
wind|cloud sky wind
wreck|burst ash hammer
`;
/** Two bodies are shared under names that say what they are for. */
const ALIAS = /** @type {Record<string, string>} */ ({ 'flag-shield': 'shield' });
/** @type {Map<string, Look>} */
export const KINDS = new Map(LIST.trim().split('\n').map(l => { const [kind, how] = l.split('|'), [body, color, sign] = how.split(' '); return [kind, { body: ALIAS[body] || body, color, sign }]; }));

/** Kinds that power and toughness follow (+1/+0, -0/-2): a slab with the numbers on it. */
const PT = /^([+-]\d+)\/([+-]\d+)$/;
const FREE = ['coin', 'hex', 'oct', 'tile', 'gem', 'crystal', 'leaf', 'shield', 'star', 'egg', 'burst', 'gear'], TINTS = Object.keys(COLORS).filter(c => c !== 'black' && c !== 'white');
/** What stands for a kind of counter. @param {string} kind @returns {Look} */
export function lookOfCounter(kind) {
  const known = KINDS.get(kind); if (known) return known;
  const pt = PT.exec(kind); if (pt) return { body: 'tile', color: pt[1][0] === '-' || pt[2][0] === '-' ? 'black' : 'green', sign: '', letters: kind };
  let h = 7; for (const c of kind) h = (h * 31 + c.charCodeAt(0)) % 100003;
  return { body: FREE[h % FREE.length], color: TINTS[Math.floor(h / 13) % TINTS.length], sign: '', letters: (kind.match(/[a-z0-9]/gi) || ['?']).slice(0, 2).join('').toUpperCase() };
}

// ---------- what the rules say a kind does by itself (rule 122.1); the others only do what a card says
const RULE = /** @type {Record<string, string>} */ ({
  '+1/+1': 'each gives +1/+1', '-1/-1': 'each gives -1/-1', loyalty: 'spent and gained by its loyalty abilities; at 0 it is put into the graveyard', defense: 'damage removes them; at 0 the battle is defeated',
  stun: 'one is removed instead of untapping', shield: 'one is removed instead of damage or destruction', finality: 'exiled instead of going to the graveyard', hone: '+1/+0 each to the equipped creature',
  poison: 'ten and the player loses', rad: 'at the start of the first main phase, mill that many and lose 1 life for each nonland card', energy: 'spent to pay {E} costs', experience: 'counted by the cards that ask for them',
  time: 'one is removed each upkeep', fade: 'one is removed each upkeep', age: 'counted by cumulative upkeep', lore: 'one more each turn: the next chapter',
});
const KEYWORD = new Set(['flying', 'first strike', 'double strike', 'deathtouch', 'decayed', 'exalted', 'haste', 'hexproof', 'indestructible', 'lifelink', 'menace', 'reach', 'shadow', 'trample', 'vigilance']);
/** "3 time counters: one is removed each upkeep" @param {Ctr} c */
export function sayCounter({ kind, n }, tail = true) {
  const why = RULE[kind] || (KEYWORD.has(kind) ? `it has ${kind}` : '');
  return `${n} ${kind} counter${n === 1 ? '' : 's'}${tail && why ? `: ${why}` : ''}`;
}

// ---------- reading a game
// Which of a permanent's lasting keywords are counters. The engine keeps both in one set (permKw), so the places that put
// a keyword COUNTER say so here. Kept beside the game, not in it: replays and saved games never see it.
/** @type {WeakMap<object, { ts: any, set: Set<string> }>} */
const MARKED = new WeakMap();
/** @param {any} o @param {...string} kinds */
export function markKeyword(o, ...kinds) { const m = MARKED.get(o); if (m && m.ts === o.ts) kinds.forEach(k => m.set.add(k)); else MARKED.set(o, { ts: o.ts, set: new Set(kinds) }); }

/** Every counter on a permanent, or on a card in another zone, the ones that matter most first. @param {any} o @returns {Ctr[]} */
export function countersOf(o) {
  /** @type {Map<string, number>} */ const m = new Map();
  const add = (/** @type {string} */ k, /** @type {any} */ n) => { if (Number(n) > 0) m.set(k, (m.get(k) || 0) + Math.round(Number(n))); };
  const bf = o.zone === 'battlefield', t = o.fx?.type || {};
  if (bf && t.planeswalker) add('loyalty', o.loyalty);
  if (bf && t.battle) add('defense', o.defense);
  add(o.counters > 0 ? '+1/+1' : '-1/-1', Math.abs(o.counters || 0));
  // (a card in exile keeps time counters only while it is suspended; an old number may still be on one that isn't)
  if (bf && o.impending > 0) add('time', o.impending);
  else if (bf || (o.zone === 'exile' && o.game?.players[o.owner]?.suspended?.includes(o))) add(o.fx?.kwN?.fading ? 'fade' : 'time', o.timeCounters);
  if (bf && o.fx?.saga) add('lore', o.lore);
  if (bf) add('age', o.age);
  for (const [k, n] of Object.entries(o.named || {})) add(k, n);
  const kw = MARKED.get(o); if (bf && kw && kw.ts === o.ts) for (const k of kw.set) if (o.permKw?.has(k)) add(k, 1);
  return [...m].map(([kind, n]) => ({ kind, n }));
}
/** The counters a player has. @param {any} p @returns {Ctr[]} */
export const playerCounters = p => ['poison', 'rad', 'energy', 'experience', 'ticket'].map(kind => ({ kind, n: Number(p[kind]) || 0 })).filter(c => c.n > 0);

// ---------- dice
/**
 * The dice that show a number: one six-sided die up to 6, one of twenty up to 20, two of ten (tens and ones) up to 99.
 * Above that no dice: a slab with the number. @param {number} n @param {boolean} [big] always the large die (loyalty)
 * @returns {{ sides: number, value: number }[]}
 */
export function diceFor(n, big = false) {
  if (n <= 6 && !big) return [{ sides: 6, value: n }];
  if (n <= 20) return [{ sides: 20, value: n }];
  if (n <= 99) return [{ sides: 10, value: Math.floor(n / 10) }, { sides: 10, value: n % 10 }];
  return [];
}
/** Where the pips of a six-sided die lie (-1, 0, 1). */
export const PIPS = /** @type {number[][][]} */ ([[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]]);
/** A number short enough for a small plate. */
export const short = (/** @type {number} */ n) => (n < 1000 ? String(n) : n < 1e6 ? `${Math.floor(n / 1000)}k` : n < 1e9 ? `${Math.floor(n / 1e6)}M` : '∞');

// ---------- where they lie on a card
export const MOST = 6;
/**
 * Places for a card's counters over its picture: x and y from the card's middle, s their size, all in card widths. More
 * than six kinds: the first five and a slab that says how many more. Both tables use these places.
 * @param {number} k how many kinds @returns {{ x: number, y: number, s: number }[]}
 */
export function places(k) {
  const n = Math.min(k, MOST), s = n <= 1 ? 0.5 : n === 2 ? 0.44 : 0.32, top = -0.2;
  if (!n) return [];
  if (n <= 2) return Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * 0.47, y: top, s }));
  const first = Math.ceil(n / 2);
  return Array.from({ length: n }, (_, i) => { const row = i < first ? 0 : 1, len = row ? n - first : first, at = row ? i - first : i; return { x: (at - (len - 1) / 2) * 0.325, y: top + (row ? 0.17 : -0.17), s }; });
}
/** What is laid down: the kinds with a place of their own, and how many had to stay out. @param {Ctr[]} list */
export const laid = list => (list.length <= MOST ? { shown: list, more: 0 } : { shown: list.slice(0, MOST - 1), more: list.length - MOST + 1 });

// ---------- the page's drawing
const f1 = (/** @type {number} */ v) => +v.toFixed(2);
const INK = '#fff8e6', PLATE = '#16131c';
const signOf = (/** @type {Look} */ l, /** @type {string} */ body, lift = 0) => {
  const [cy, k] = seatOf(body), y = cy - lift, d = SIGNS[l.sign], dark = ['white', 'bone', 'yellow', 'silver', 'gold', 'cyan', 'pink', 'amber'].includes(l.color), ink = dark ? '#2a2016' : INK;
  if (l.letters) return `<text x="12" y="${f1(y + (l.letters.length > 2 ? 2.2 : lift ? 2.4 : 3.4))}" font-size="${l.letters.length > 2 ? 6.2 : lift ? 8 : 9.5}" font-weight="900" font-family="Arial,sans-serif" text-anchor="middle" fill="${ink}">${esc(l.letters)}</text>`;
  if (!d) return '';
  const s = k * (lift ? 0.86 : 1), at = `transform="translate(${f1(12 - 12 * s)} ${f1(y - 12 * s)}) scale(${f1(s)})"`;
  return d[0] === '~' ? `<path ${at} d="${d.slice(1)}" fill="none" stroke="${ink}" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/>` : `<path ${at} d="${d}" fill="${ink}" fill-rule="evenodd"/>`;
};
/** the number on its plate, at the foot of a token */
const plate = (/** @type {number} */ n) => { const t = short(n), w = 6.2 + t.length * 5.2; return `<rect x="${f1(12 - w / 2)}" y="13.6" width="${f1(w)}" height="10.6" rx="3" fill="${PLATE}" stroke="${INK}" stroke-width=".9"/><text x="12" y="22.2" font-size="9.6" font-weight="900" font-family="Arial,sans-serif" text-anchor="middle" fill="${INK}">${t}</text>`; };
/** one die, seen from above */
function dieSvg(/** @type {{ sides: number, value: number }} */ d, /** @type {string} */ color, x = 0, s = 1) {
  const [c, r] = COLORS[color], pip = color === 'black' ? '#ff7a6a' : INK, tx = (/** @type {number} */ y, /** @type {number} */ size) => `<text x="12" y="${y}" font-size="${size}" font-weight="900" font-family="Arial,sans-serif" text-anchor="middle" fill="${pip}">${d.value}</text>`;
  const open = `<g transform="translate(${f1(x)} ${f1(12 - 12 * s)}) scale(${s})">`;
  if (d.sides === 6) return `${open}<rect x="1.5" y="3" width="21" height="20.4" rx="4.6" fill="${r}"/><rect x="1.500" y="1" width="21" height="20.400" rx="4.600" fill="${c}"/><rect x="3" y="2.300" width="18" height="8.500" rx="3.600" fill="#fff" opacity=".17"/>${PIPS[d.value].map(([a, b]) => `<circle cx="${f1(12 + a * 5.6)}" cy="${f1(11.2 + b * 5.6)}" r="2.35" fill="${pip}"/>`).join('')}</g>`;
  if (d.sides === 10) return `${open}<path d="M12 .8L21.500 11L20 16.500L12 23.200L4 16.500L2.500 11Z" fill="${r}"/><path d="M12 .800L18.800 13.300L12 17.600L5.200 13.300Z" fill="${c}"/><path d="M12 .800L18.800 13.300L21.500 11ZM12 .800L5.200 13.300L2.500 11Z" fill="${c}" opacity=".6"/><path d="M12 .800L12 17.600L5.200 13.300Z" fill="#fff" opacity=".12"/>${tx(14.300, 10.500)}</g>`;
  return `${open}<path d="M12 .5L22.200 6.200V17.800L12 23.500L1.800 17.800V6.200Z" fill="${r}"/><path d="M12 4.200L19.400 17H4.600Z" fill="${c}"/><path d="M12 .500L22.200 6.200L12 4.200ZM1.800 6.200L12 .500V4.200ZM22.200 6.200L19.400 17L12 4.200ZM1.800 6.200L12 4.200L4.600 17Z" fill="${c}" opacity=".72"/><path d="M19.400 17L22.200 6.200V17.800ZM4.600 17L1.800 6.200V17.800ZM4.600 17H19.400L12 23.500Z" fill="${c}" opacity=".45"/>${tx(15.9, d.value > 9 ? 8.6 : 10)}</g>`;
}
/** how far a sign moves up to make room for the number's plate */
export const LIFT = 3.4;
/** @type {Map<string, string>} */ const drawn = new Map();
/** A counter's object as SVG, with how many there are. @param {string} kind @param {number} [n] */
export function counterSvg(kind, n = 1) {
  const key = `${kind}|${n}`, had = drawn.get(key); if (had) return had;
  const l = lookOfCounter(kind), dice = l.body === 'd6' || l.body === 'd20' ? diceFor(n, l.body === 'd20') : [];
  let g;
  if (dice.length === 2) g = dieSvg(dice[0], l.color, -2.4, 0.74) + dieSvg(dice[1], l.color, 8.7, 0.74);
  else if (dice.length) g = dieSvg(dice[0], l.color);
  else {
    const body = BODIES[l.body] ? l.body : 'brick', [c, r] = COLORS[l.color], d = BODIES[body], [cy] = seatOf(body), many = n > 1 || body !== l.body;
    const inner = `transform="translate(${f1(12 * 0.16)} ${f1(cy * 0.16)}) scale(.84)"`;
    g = `<path d="${d}" fill="#000" opacity=".45" transform="translate(0 1)"/><path d="${d}" fill="${r}"/><path d="${d}" fill="${c}" ${inner}/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".9" ${inner}/>`
      + (body !== l.body ? `<text x="12" y="${n > 9999 ? 15.2 : 16}" font-size="${short(n).length > 3 ? 8.6 : 11}" font-weight="900" font-family="Arial,sans-serif" text-anchor="middle" fill="${INK}">${short(n)}</text>` : signOf(l, body, many ? LIFT : 0) + (many ? plate(n) : ''));
  }
  const svg = `<svg viewBox="-.6 -.6 25.2 26" aria-hidden="true" focusable="false">${g}</svg>`;
  if (drawn.size > 900) drawn.clear();
  drawn.set(key, svg);
  return svg;
}
/** The objects that lie on a card on the page. @param {Ctr[]} list @returns {string} */
export function countersHtml(list) {
  if (!list.length) return '';
  const { shown, more } = laid(list), at = places(list.length);
  return shown.map((c, i) => `<span class="ctk" style="--x:${f1(at[i].x)};--y:${f1(at[i].y)};--s:${at[i].s}" data-ctr="${esc(c.kind)}" title="${esc(sayCounter(c))}">${counterSvg(c.kind, c.n)}</span>`).join('')
    + (more ? `<span class="ctk ctk-more" style="--x:${f1(at[MOST - 1].x)};--y:${f1(at[MOST - 1].y)};--s:${at[MOST - 1].s}" title="${esc(list.slice(MOST - 1).map(c => sayCounter(c, false)).join(', '))}">+${more}</span>` : '');
}
/** One line for a list: the object, how many, and what it does. @param {Ctr} c */
export const counterRow = c => `<li><span class="ctk-i">${counterSvg(c.kind, c.n)}</span> <span>${esc(sayCounter(c))}</span></li>`;
/** The object as a small picture in a line of text. @param {string} kind */
export const counterIcon = kind => `<span class="ctk-i">${counterSvg(kind, 1)}</span>`;
