// The turn-order dice on screen (Round 12, items 2130 to 2134): every player's d20 tumbles and settles on its roll,
// tinted in that seat's color, with the players' chips underneath; tied players roll again; then a banner names who
// goes first and why. Only shows what the engine already rolled (game.turnRoll12), so it never changes the game.
// Thrown as real solids while the 3D table is on (dice3.js), else drawn with CSS (a twenty-sided shape from a clip path);
// "Fewer animations" skips the tumbling.
import { esc } from './util.js';
import { canThrow, throwDice } from './dice3.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));

/**
 * @param {{ seat: number, roll: number }[][]} rounds
 * @param {{ name: string, color: string, art?: string }[]} players
 * @param {{ calm?: boolean, title?: string, sub?: string, quick?: boolean, deep?: boolean, sides?: number }} [opts]
 */
export async function showDice(rounds, players, opts = {}) {
  if (typeof document === 'undefined' || !rounds?.length) return;
  document.querySelector('.dice12')?.remove();
  const box = document.createElement('div');
  box.className = 'dice12';
  box.setAttribute('role', 'status');
  box.setAttribute('aria-live', 'polite');
  document.body.append(box);
  const chip = p => `<span class="d12-chip" style="--pc:${esc(p.color)}"><i style="background-image:url(&quot;${esc(p.art || '')}&quot;)"></i>${esc(p.name)}</span>`;
  for (let k = 0; k < rounds.length; k++) {
    const r = rounds[k];
    box.innerHTML = `<div class="d12-head"><b>${k ? 'Tied: roll again' : esc(opts.title || 'Turn order')}</b><span class="muted">${esc(opts.sub || 'Each player rolls a d20. Highest goes first.')}</span></div>
      <div class="d12-dice">${r.map(x => `<div class="d12-die${opts.calm ? '' : ' tumble'}" data-sides="${opts.title ? 'd' : 20}" style="--pc:${esc(players[x.seat]?.color || '#888')}" data-roll="${x.roll}"><span>?</span></div>`).join('')}</div>
      <div class="d12-chips">${r.map(x => chip(players[x.seat] || { name: `Seat ${x.seat + 1}`, color: '#888' })).join('')}</div>`;
    const top = Math.max(...r.map(x => x.roll)), sides = opts.sides || 20;
    const solids = opts.deep && !opts.calm && canThrow(sides) ? throwDice(box, r.map((x, i) => ({ el: box.querySelectorAll('.d12-die')[i], roll: x.roll, color: players[x.seat]?.color || '', high: x.roll === top })), { sides, ms: opts.quick ? 800 : 1250 }) : null;
    box.classList.toggle('solid', !!solids);
    await sleep(opts.calm ? 150 : opts.quick ? (solids ? 800 : 600) : solids ? 1250 : 900);
    box.querySelectorAll('.d12-die').forEach((d, i) => {
      d.classList.remove('tumble');
      d.querySelector('span').textContent = String(r[i].roll);
      d.classList.toggle('high', r[i].roll === top);
      d.setAttribute('aria-label', `${players[r[i].seat]?.name}: ${r[i].roll}`);
    });
    await sleep(opts.calm ? 600 : opts.quick ? 900 : 1300);
    solids?.stop();
  }
  box.remove();
}

/**
 * (item 2131) Who goes first and why, as a short banner over the table.
 * @param {string} name @param {string} color @param {string} why
 */
export function firstBanner(name, color, why) {
  if (typeof document === 'undefined') return;
  document.querySelector('.first12')?.remove();
  const b = document.createElement('div');
  b.className = 'first12';
  b.setAttribute('role', 'status');
  b.style.setProperty('--pc', color);
  b.innerHTML = `<small>Goes first</small><b>${esc(name)}</b><span class="muted">${esc(why)}</span>`;
  document.body.append(b);
  setTimeout(() => b.classList.add('out'), 2600);
  setTimeout(() => b.remove(), 3200);
}
