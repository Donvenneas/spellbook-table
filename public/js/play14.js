// In the game and around it (Round 12, fourth study, MANAFOLD-STUDY sections AA and AB, items 2355 to 2378): the card
// of the game, life over the game, the commander damage grid, a turn summary, the mana you can make, AI seats as
// personalities with a level, a pace for AI turns and short table-talk lines from the AI's own read. Only reading the
// game: nothing here changes what happens in it, so replays stay exact. Pure functions; our own design and wording.

import { levelOf } from './aiskill.js';

const isLand = c => !!c?.fx?.type?.land;
const plain = html => String(html || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

/**
 * (item 2356) The card that mattered most, with a line why: the last piece of a winning combo, else the card that dealt
 * the most damage for the winner (read from the log: "X deals N damage to …"), else the winner's most cast card.
 * @param {{ logEntries: { html: string }[], winner?: any, players: any[] }} g
 * @param {{ combo?: { pieces: string[], last?: string } | null, casts?: Map<string, number> }} [seen] what main.js saw
 */
export function cardOfTheGame(g, seen = {}) {
  const w = g.winner;
  if (!w) return null;
  if (seen.combo?.pieces?.length) {
    const name = seen.combo.last || seen.combo.pieces[seen.combo.pieces.length - 1];
    return { name, why: `The last piece of the combo that won (${seen.combo.pieces.join(' + ')}).` };
  }
  const mine = new Set([...w.battlefield, ...w.graveyard, ...w.command, ...w.exile, ...w.hand].map(o => o.card?.name).filter(Boolean));
  const dmg = new Map();
  for (const e of g.logEntries || []) {
    const t = plain(e.html);
    const m = t.match(/^(.+?) deals (\d+) (?:combat )?damage to /);
    if (m && mine.has(m[1])) dmg.set(m[1], (dmg.get(m[1]) || 0) + +m[2]);
  }
  const top = [...dmg].sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= 5) return { name: top[0], why: `${top[1]} damage for ${w.name}.` };
  const cast = [...(seen.casts || new Map())].filter(([k]) => k.startsWith(`${w.idx}:`)).sort((a, b) => b[1] - a[1])[0];
  if (cast) return { name: cast[0].slice(cast[0].indexOf(':') + 1), why: `Cast ${cast[1]} time${cast[1] === 1 ? '' : 's'} by ${w.name}.` };
  return null;
}

/**
 * (item 2357) Life over the game: one series a player, from each board's life log ([{ turn, life }]), as points on a
 * shared turn axis. @param {{ name: string, color: string, log: { turn: number, life: number }[] }[]} seats
 */
export function lifeSeries(seats) {
  const turns = Math.max(1, ...seats.flatMap(s => s.log.map(x => x.turn || 0)));
  return {
    turns,
    series: seats.map(s => {
      const pts = [];
      let life = s.log[0]?.life ?? 40;
      for (let t = 0; t <= turns; t++) { for (const x of s.log) if ((x.turn || 0) === t) life = x.life; pts.push(life); }
      return { name: s.name, color: s.color, points: pts };
    }),
  };
}
/** (item 2357) the chart as SVG; every value also in the label */
export function lifeChartSvg(data, esc) {
  const W = 360, H = 150, L = 30, B = 18, T = 8;
  const max = Math.max(1, ...data.series.flatMap(s => s.points));
  const x = t => L + (t / Math.max(1, data.turns)) * (W - L - 8), y = v => T + (1 - Math.max(0, v) / max) * (H - T - B);
  const said = data.series.map(s => `${s.name}: ${s.points[0]} to ${s.points.at(-1)}`).join('; ');
  return `<svg class="life14" viewBox="0 0 ${W} ${H}" role="img" aria-label="Life over the game. ${esc(said)}">
    <line class="lc-grid" x1="${L}" x2="${W - 8}" y1="${y(0)}" y2="${y(0)}"/><text class="lc-t" x="${L - 4}" y="${y(max) + 4}" text-anchor="end">${max}</text><text class="lc-t" x="${L - 4}" y="${y(0)}" text-anchor="end">0</text>
    <text class="lc-t" x="${W - 8}" y="${H - 4}" text-anchor="end">turn ${data.turns}</text>
    ${data.series.map(s => `<polyline points="${s.points.map((v, t) => `${x(t).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}" fill="none" stroke="${esc(s.color)}" stroke-width="2"><title>${esc(s.name)}</title></polyline>`).join('')}</svg>`;
}

/**
 * (item 2359) Commander damage as a grid: rows are who took it, columns whose commander dealt it.
 * @param {{ players: any[], objects: Map<number, any> }} g
 */
export function cmdDamageGrid(g) {
  const n = g.players.length;
  const rows = g.players.map(p => {
    const cells = Array(n).fill(0);
    for (const [iid, d] of Object.entries(p.cmdDamage || {})) { const o = g.objects.get(+iid); if (o && o.owner != null) cells[o.owner] += d; }
    return { name: p.name, color: p.color, cells };
  });
  return { names: g.players.map(p => p.name), rows, any: rows.some(r => r.cells.some(c => c > 0)) };
}

/**
 * (item 2366) What changed since your last turn, from what main.js gathered between your turns: spells cast by each
 * player, life changes, who went out. @param {{ casts: { p: number, name: string }[], life: Record<number, number>, out: number[] }} since
 * @param {any[]} players @param {number} me
 */
export function turnSummary(since, players, me) {
  const parts = [];
  for (const p of players) {
    if (p.idx === me) continue;
    const c = since.casts.filter(x => x.p === p.idx);
    const d = since.life[p.idx] || 0;
    const bits = [];
    if (c.length) bits.push(c.length === 1 ? `cast ${c[0].name}` : `cast ${c.length} spells (${c.slice(-2).map(x => x.name).join(', ')}…)`);
    if (d) bits.push(`${d > 0 ? 'gained' : 'lost'} ${Math.abs(d)} life`);
    if (bits.length) parts.push(`${p.name} ${bits.join(' and ')}`);
  }
  const mine = since.life[me] || 0;
  if (mine) parts.push(`you ${mine > 0 ? 'gained' : 'lost'} ${Math.abs(mine)} life`);
  for (const i of since.out) parts.push(`${players[i]?.name || 'A player'} is out`);
  return parts.length ? `Since your last turn: ${parts.join('; ')}.` : '';
}

/**
 * (item 2367) The mana your untapped sources can make right now, by color: each untapped land or mana permanent counts
 * once for every color it can make; "any" for sources of any color. Not a promise (costs and conditions aside).
 * @param {any} p a player
 */
export function manaReady(p) {
  const out = { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0, any: 0, total: 0 };
  for (const o of p.battlefield || []) {
    if (o.tapped || o.phased) continue;
    const prod = o.card?.produced || [];
    const isSource = isLand(o.card) || (o.fx?.mana && !o.fx.mana.sac && !(o.fx?.type?.creature && o.sick));
    if (!isSource || !prod.length) continue;
    out.total++;
    if (prod.length >= 5) { out.any++; continue; }
    for (const c of prod) if (c in out) out[c]++;
  }
  return out;
}

// ---------- AI seats (2370 to 2378)
const STYLE_WORDS = { aggro: 'Aggressive', aggressive: 'Aggressive', combo: 'Combo', control: 'Control', defensive: 'Careful', midrange: 'Steady', cedh: 'Sharp', ramp: 'Big plays', tempo: 'Quick', casual: 'Relaxed', random: 'Wild' };
/** (item 2370) an AI seat's one-word style chip from its pilot style */
export const styleWord = style => STYLE_WORDS[String(style || '').toLowerCase()] || (style ? String(style)[0].toUpperCase() + String(style).slice(1) : 'Steady');
/**
 * (item 2371) An AI seat's level on the same 1-60 scale players have: from its bracket and how loosely it plays
 * (BRACKET_NOISE). @param {number | null} bracket @param {number} noise 0 sharp … 0.45 loose
 */
export function botLevel(bracket, noise = 0, /** @type {string | null} */ strength = null) {
  // (a level chosen for the table counts, not the deck's bracket)
  const at = { beginner: 5, easy: 15, normal: 28, hard: 42, expert: 52, competitive: 58 }[levelOf(strength) || ''];
  if (at) return at;
  const b = bracket || 3;
  return Math.max(1, Math.min(60, Math.round(b * 10 + 8 - noise * 40)));
}
/** (item 2376) AI pace: how long the table waits after each AI decision, in beats (presentation only) */
export const AI_PACES = { quick: { label: 'Quick', wait: 0 }, natural: { label: 'Natural (short pauses)', wait: 0.6 }, slow: { label: 'Slow (for learning)', wait: 1.6 } };
/**
 * (item 2378) A short table-talk line from the AI's own read of the table, or ''. Only from public facts.
 * @param {{ threat?: string | null, holding?: boolean, life?: number, lowest?: string | null }} read
 */
export function tableTalk(read) {
  if (read.threat) return `${read.threat}, you're the threat here.`;
  if (read.holding) return 'Holding up mana.';
  if (read.life != null && read.life <= 10) return 'Getting low over here.';
  if (read.lowest) return `${read.lowest} looks open.`;
  return '';
}
