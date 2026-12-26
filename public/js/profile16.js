// Progress → Overview and Statistics (Phase 9): your profile (name, picture, level, preferred formats, favorite decks and
// commanders, latest games and achievements) and the full tables. HTML only, from stats16.js and achievements.js.
import { esc } from './util.js';
import { formatOf } from './formats.js';
import { topRows, favoriteCards, yourGame } from './stats16.js';
import { GROUPS } from './achievements.js';

export const pct = (/** @type {number} */ w, /** @type {number} */ g) => (g ? `${Math.round((w / g) * 100)}%` : '–');
export const fmtName = (/** @type {string} */ k) => (k === 'unknown' ? 'Before formats were noted' : formatOf(k).name);
const mins = (/** @type {number} */ s) => (s >= 5400 ? `${(s / 3600).toFixed(1)} h` : `${Math.max(1, Math.round(s / 60))} min`);
const tile = (/** @type {string} */ l, /** @type {any} */ v) => `<div class="stat"><b class="stat-v">${esc(String(v))}</b><span class="stat-l">${esc(l)}</span></div>`;
const none = '<p class="muted">Play a seat yourself to a finish and it is counted here.</p>';

/** @param {any} t totals @param {{ name: string, pic: string, level: any, recent: any[], achievements: any[], when: (n: number) => string, img: (u: string) => string }} o */
export function overviewHtml(t, o) {
  const fav = topRows(t.byFormat, 3).filter(r => r.key !== 'unknown').map(r => fmtName(r.key));
  const list = (/** @type {any[]} */ rows, /** @type {(k: string) => string} */ name) => rows.length ? `<ul class="ov-list">${rows.map(r => `<li><b>${esc(name(r.key))}</b> <span class="muted">${r.games} game${r.games === 1 ? '' : 's'}, ${r.wins} won (${pct(r.wins, r.games)})</span></li>`).join('')}</ul>` : '<p class="muted">Not yet.</p>';
  const mine = o.recent.map(h => ({ h, y: yourGame(h) })).filter(x => x.y).slice(0, 6);
  const got = o.achievements.filter(a => a.at).sort((a, b) => b.at - a.at), next = o.achievements.filter(a => !a.at && a.n > 0).sort((a, b) => b.n / b.need - a.n / a.need).slice(0, 3);
  return `<div class="ov-head">${o.pic ? `<img class="ov-pic" src="${esc(o.pic)}" alt="">` : `<span class="ov-pic" aria-hidden="true">${esc((o.name || 'You').trim().slice(0, 1).toUpperCase())}</span>`}
      <div><label>Your name <input class="input" id="ovName" maxlength="24" value="${esc(o.name)}" placeholder="Shown on the seat you play"></label>
      <p class="muted">Level ${o.level.level} · ${o.level.into} of ${o.level.need} points to the next${fav.length ? ` · plays mostly ${esc(fav.join(', '))}` : ''}</p></div>
      <button class="btn small ghost" id="ovPic">Choose a picture…</button></div>
    ${t.games ? `<div class="stat-row">${tile('Games', t.games)}${tile('Won', t.wins)}${tile('Win rate', pct(t.wins, t.games))}${tile('Best streak', t.best.streak)}</div>` : none}
    <div class="ov-cols"><section><h3>Your decks</h3>${list(topRows(t.byDeck, 5), k => k)}</section>
      <section><h3>Your commanders</h3>${list(topRows(t.byCommander, 5), k => k)}</section>
      <section><h3>Latest games</h3>${mine.length ? `<ul class="ov-list">${mine.map(({ h, y }) => `<li><b class="${y?.won ? 'good' : ''}">${y?.won ? 'Won' : y?.draw ? 'Draw' : 'Lost'}</b> with ${esc(y?.me.deck || '')} <span class="muted">${esc(h.format ? fmtName(h.format) : '')} ${esc(o.when(h.at))}</span></li>`).join('')}</ul>` : '<p class="muted">Not yet.</p>'}</section>
      <section><h3>Achievements <span class="muted">${got.length} of ${o.achievements.length}</span></h3>${got.length || next.length ? `<ul class="ov-list">${got.slice(0, 4).map(a => `<li>🏅 <b>${esc(a.name)}</b> <span class="muted">${esc(a.text)}</span></li>`).join('')}${next.map(a => `<li>○ ${esc(a.name)} <span class="muted">${esc(a.text)}: ${a.n} of ${a.need}</span></li>`).join('')}</ul>` : '<p class="muted">Not yet.</p>'}</section></div>`;
}
/** @param {any} t */
export function statsHtml(t) {
  const table = (/** @type {string} */ title, /** @type {string} */ head, /** @type {any[]} */ rows, name = (/** @type {string} */ k) => k) => rows.length ? `<section><h3>${title}</h3><table class="stat-table"><thead><tr><th>${head}</th><th class="num">Games</th><th class="num">Won</th><th class="num">Win rate</th><th class="num">Rounds</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(name(r.key))}</td><td class="num">${r.games}</td><td class="num">${r.wins}</td><td class="num">${pct(r.wins, r.games)}</td><td class="num">${(r.rounds / r.games).toFixed(1)}</td></tr>`).join('')}</tbody></table></section>` : '';
  if (!t.games) return none;
  const COL = /** @type {Record<string, string>} */ ({ W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green' }), cap = (/** @type {string} */ k) => k[0].toUpperCase() + k.slice(1);
  return `<div class="stat-row">${tile('Games', t.games)}${tile('Won', t.wins)}${tile('Lost', t.losses)}${t.draws ? tile('Drawn', t.draws) : ''}${tile('Win rate', pct(t.wins, t.games))}</div>
    <div class="stat-row">${tile('Average rounds', (t.rounds / t.games).toFixed(1))}${t.timed ? tile('Average time', mins(t.secs / t.timed)) : ''}${tile('Fastest win', t.best.fastest ? `round ${t.best.fastest}` : '–')}${tile('Most damage', t.best.damage)}${tile('Most spells', t.best.spells)}${tile('Combos', t.combos)}</div>
    ${t.games < 20 ? '<p class="muted">Win rates over fewer than about 20 games are mostly luck.</p>' : ''}
    ${table('By format', 'Format', topRows(t.byFormat, 25), fmtName)}${table('By AI level', 'Level', topRows(t.byLevel, 10), cap)}${table('By commander', 'Commander', topRows(t.byCommander, 15))}
    ${table('By deck', 'Deck', topRows(t.byDeck, 15))}${table('By deck color', 'Color', topRows(t.byColor, 5), k => COL[k] || k)}${table('By table size', 'Players', topRows(t.bySeats, 9))}
    ${table('Cards you cast most', 'Card', topRows(t.cards, 15))}${table('Cards you win with', 'Card (3 games or more)', favoriteCards(t))}`;
}
/** @param {any[]} list achievementList() @param {(n: number) => string} when */
export const achievementsHtml = (list, when) => `<p class="muted">${list.filter(a => a.at).length} of ${list.length} earned. They are only for show, and an earned one is never taken away.</p>${GROUPS.map(([g, name]) => { const l = list.filter(a => a.group === g); return `<h3>${esc(name)} <span class="muted">${l.filter(a => a.at).length} of ${l.length}</span></h3><div class="ach-grid">${l.map(a => `<div class="ach ${a.at ? 'got' : ''}"><b>${a.at ? '🏅 ' : ''}${esc(a.name)}</b><span class="muted">${esc(a.text)}</span>${a.at ? `<small class="muted">Earned ${esc(when(a.at))}</small>` : `<progress max="${a.need}" value="${a.n}" aria-label="${esc(a.name)}: ${a.n} of ${a.need}"></progress><small class="muted">${a.n.toLocaleString()} of ${a.need.toLocaleString()}</small>`}</div>`).join('')}</div>`; }).join('')}`;
