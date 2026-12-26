// The block planner (1.116.0): declaring blockers on one panel, the partner of attackplan.js.
// The old question asked for one creature, then for the attacker it blocks, over and over, with no way back. Here every
// attacker is a lane with what would happen to it; creatures are selected (here or on the board) and sent to a lane, taken
// back, or dragged. The finished declaration is one recorded answer ({ d: { block } } in the human seat's record); the old
// answers still mean what they meant. The first half is plain logic (tests/attacks.mjs), the second draws the panel.
import { esc } from './util.js';
import { groupChip } from './attackplan.js';

const n0 = x => Math.max(0, x || 0);
/** Who can block what: { free: [{ o, can: attackers }], unavailable: [{ o, why }], attackers }. */
export function blockOptions(g, q, attackers) {
  const free = [], unavailable = [];
  for (const o of q.battlefield) {
    if (!o.fx.type.creature || g.dormant?.(o)) continue;
    const can = o.tapped ? [] : attackers.filter(a => g.canBlock(o, a));
    if (can.length) free.push({ o, can }); else unavailable.push({ o, why: o.tapped ? 'tapped' : "can't block these attackers" });
  }
  return { free, unavailable, attackers };
}
/** The declaration combat.js reads ([{ b, a }]) from a plan (Map of blocker iid → attacker iid); illegal pairs are dropped. */
export function planToBlocks(g, q, attackers, plan) {
  const out = [];
  for (const { o, can } of blockOptions(g, q, attackers).free) { const a = can.find(x => x.iid === plan.get(o.iid)); if (a) out.push({ b: o, a }); }
  return out;
}
/** The recorded form, [[blocker iid, attacker iid], …], and back: every entry is checked against the game as it is. */
export const blocksToRecord = list => list.map(x => [x.b.iid, x.a.iid]);
export function recordToBlocks(g, q, attackers, rec) {
  const plan = new Map();
  if (Array.isArray(rec)) for (const e of rec) if (Array.isArray(e) && typeof e[0] === 'number' && typeof e[1] === 'number') plan.set(e[0], e[1]);
  return planToBlocks(g, q, attackers, plan);
}
/**
 * What one attacker and its blockers would do to each other from power, toughness, deathtouch, first strike,
 * indestructible and damage already marked: { dies, lost (blockers that would die), through (damage to you), alone
 * (menace with one blocker: the block won't count) }. A forecast to read, never used by the game.
 */
export function forecast(g, a, blockers) {
  const P = n0(g.power(a)), twice = g.has(a, 'double strike') ? 2 : 1;
  if (!blockers.length) return { dies: false, lost: [], through: P * twice, alone: false };
  if (g.has(a, 'menace') && blockers.length === 1) return { dies: false, lost: [], through: P * twice, alone: true };
  const left = o => g.toughness(o) - n0(o.damage), early = o => g.has(o, 'first strike') || g.has(o, 'double strike');
  const kills = (list, x) => !g.has(x, 'indestructible') && list.length > 0 && (list.some(b => n0(g.power(b)) > 0 && g.has(b, 'deathtouch')) || list.reduce((s, b) => s + n0(g.power(b)) * (g.has(b, 'double strike') ? 2 : 1), 0) >= left(x));
  // (a creature that strikes first may leave nobody to strike back)
  const hit = () => { const lost = []; let dmg = P * twice; for (const b of [...blockers].sort((x, y) => left(x) - left(y))) { const need = g.has(a, 'deathtouch') ? 1 : Math.max(1, left(b)); if (dmg < need) break; dmg -= need; if (!g.has(b, 'indestructible')) lost.push(b); } return { lost, over: n0(P * twice - blockers.reduce((s, b) => s + (g.has(a, 'deathtouch') ? 1 : Math.max(1, left(b))), 0)) }; };
  const h = hit(), firstBlockers = blockers.filter(early);
  if (!early(a) && kills(firstBlockers, a)) return { dies: true, lost: [], through: 0, alone: false };
  const strikers = early(a) ? blockers.filter(b => early(b) || !h.lost.includes(b)) : blockers;
  return { dies: kills(strikers, a), lost: h.lost, through: g.has(a, 'trample') ? h.over : 0, alone: false };
}
/** The whole combat for you: { list, through, life, lethal }. */
export function blockSummary(g, q, attackers, plan) {
  const list = planToBlocks(g, q, attackers, plan);
  // (an attacker sent at your planeswalker or battle doesn't hit you)
  const through = attackers.filter(a => !a.attackingObj).reduce((s, a) => s + forecast(g, a, list.filter(x => x.a === a).map(x => x.b)).through, 0);
  return { list, through, life: q.life - through, lethal: through >= q.life };
}

/** Draws the planner. ctx: { g, q, attackers, view, done(list | 'ai') } → { toggle(o), confirm(), state } */
export function blockPlanner(host, ctx) {
  const { g, q, attackers, view } = ctx, opts = blockOptions(g, q, attackers), plan = new Map(), sel = new Set();
  const byIid = new Map(opts.free.map(x => [x.o.iid, x])), root = document.createElement('div');
  root.className = 'atk-plan blk-plan'; host.append(root);
  let msg = '';
  const send = (iids, a) => { const no = []; for (const i of iids) { const x = byIid.get(i); if (!x) continue; if (x.can.includes(a)) plan.set(i, a.iid); else no.push(x.o.card.name); } sel.clear(); msg = no.length ? `${no.join(', ')} can't block ${a.card.name}.` : ''; draw(); };
  const btn = (label, title, on, cls = 'btn') => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = label; if (title) b.title = title; b.addEventListener('click', e => { e.stopPropagation(); on(); }); return b; };
  const div = cls => { const d = document.createElement('div'); d.className = cls; return d; };
  const kws = o => ['flying', 'trample', 'deathtouch', 'lifelink', 'first strike', 'double strike', 'menace', 'reach', 'indestructible'].filter(k => g.has(o, k)).join(', ');
  const api = {
    state: { plan, sel },
    // (an attacker clicked on the table takes the selected creatures; one of yours is selected or taken back)
    toggle(o) { if (attackers.includes(o)) { if (sel.size) send([...sel], o); else { msg = `Select your creatures first, then click ${o.card.name}.`; draw(); } return; } if (!byIid.has(o.iid)) return; if (plan.has(o.iid)) plan.delete(o.iid); else if (sel.has(o.iid)) sel.delete(o.iid); else sel.add(o.iid); msg = ''; draw(); },
    confirm() { ctx.done(planToBlocks(g, q, attackers, plan)); },
  };
  function draw() {
    // (the panel is drawn anew: the keyboard stays where it was)
    const at = root.contains(document.activeElement) ? [...root.querySelectorAll('button, input')].indexOf(/** @type {any} */ (document.activeElement)) : -1;
    if (at >= 0) queueMicrotask(() => { const all = /** @type {HTMLElement[]} */ ([...root.querySelectorAll('button, input')]); all[Math.min(at, all.length - 1)]?.focus({ preventScroll: true }); });
    root.innerHTML = '';
    for (const { o } of opts.free) view?.cards?.get(o.iid)?.classList.toggle('chosen', plan.has(o.iid) || sel.has(o.iid));
    const lanes = div('atk-lanes'); root.append(lanes);
    for (const a of attackers) {
      const mine = opts.free.filter(x => plan.get(x.o.iid) === a.iid).map(x => x.o), f = forecast(g, a, mine), lane = div(`atk-lane${mine.length ? ' has' : ''}`), k = kws(a);
      lane.style.setProperty('--pc', g.players[a.controller]?.color || '');
      const head = btn('', sel.size ? `Block ${a.card.name} with the selected creatures` : 'Select your creatures below, then click here', () => api.toggle(a), 'atk-lane-head');
      head.innerHTML = `<span class="atk-who"><b>${esc(a.card.name)}</b><span class="muted">${g.power(a)}/${g.toughness(a)}${k ? ` · ${esc(k)}` : ''}</span></span><span class="atk-count">${mine.length ? `🛡 ${mine.length}` : '—'}</span>`;
      const say = div('atk-note'); say.textContent = f.alone ? 'Menace: needs two blockers' : !mine.length ? `${f.through} damage comes through` : `${f.dies ? 'It would die' : 'It would live'}${f.lost.length ? `; you'd lose ${f.lost.map(b => b.card.name).join(', ')}` : ''}${f.through ? `; ${f.through} tramples through` : ''}`;
      lane.append(head, say);
      if (mine.length) { const row = div('atk-lane-btns'); for (const b of mine) row.append(btn(`${b.card.name} ✕`, `Take ${b.card.name} back`, () => { plan.delete(b.iid); draw(); }, 'btn small')); lane.append(row); }
      lane.addEventListener('dragover', e => { e.preventDefault(); lane.classList.add('drop'); });
      lane.addEventListener('dragleave', () => lane.classList.remove('drop'));
      lane.addEventListener('drop', e => { e.preventDefault(); const i = +(e.dataTransfer?.getData('text/plain') || 0); if (byIid.has(i)) send(sel.has(i) ? [...sel] : [i], a); });
      lanes.append(lane);
    }
    const grid = div('atk-grid'); grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', 'Your creatures'); root.append(grid);
    const alike = new Map(), grouped = new Set();
    for (const { o, can } of opts.free) { const k = [o.card.name, g.power(o), g.toughness(o), kws(o), can.map(a => a.iid).join(), plan.get(o.iid) || ''].join('|'); alike.set(k, [...(alike.get(k) || []), o]); }
    for (const list of alike.values()) {
      if (list.length < 5) continue;
      for (const o of list) grouped.add(o);
      const o = list[0], a = attackers.find(x => x.iid === plan.get(o.iid));
      grid.append(groupChip(list.map(x => x.iid), o.card.name, `${g.power(o)}/${g.toughness(o)} each${a ? ` · blocks ${a.card.name}` : ''}`, sel, draw, a ? { color: g.players[a.controller]?.color, label: 'Take back', title: 'None of these block', back: () => { for (const x of list) plan.delete(x.iid); draw(); } } : null));
    }
    for (const { o } of opts.free) {
      if (grouped.has(o)) continue;
      const a = attackers.find(x => x.iid === plan.get(o.iid)), chip = btn('', a ? `Blocking ${a.card.name}: click to take it back` : 'Click to select, or drag onto an attacker', () => api.toggle(o), `atk-chip${sel.has(o.iid) ? ' sel' : ''}${a ? ' set' : ''}`);
      chip.dataset.iid = String(o.iid); chip.draggable = true; chip.setAttribute('aria-pressed', String(sel.has(o.iid)));
      chip.innerHTML = `<span class="atk-name">${esc(o.card.name)}</span><span class="atk-pt">${g.power(o)}/${g.toughness(o)}</span><span class="atk-to">${a ? `blocks ${esc(a.card.name)}` : esc(kws(o)) || 'free'}</span>`;
      chip.addEventListener('dragstart', e => { e.dataTransfer?.setData('text/plain', String(o.iid)); }); grid.append(chip);
    }
    for (const { o, why } of opts.unavailable) { const chip = btn('', `${o.card.name}: ${why}`, () => {}, 'atk-chip off'); chip.disabled = true; chip.innerHTML = `<span class="atk-name">${esc(o.card.name)}</span><span class="atk-pt">${g.power(o)}/${g.toughness(o)}</span><span class="atk-to">${esc(why)}</span>`; grid.append(chip); }
    const s = blockSummary(g, q, attackers, plan), sum = div('atk-sum'); sum.setAttribute('aria-live', 'polite');
    sum.innerHTML = `<b>${s.through} damage</b> would come through: ${q.life} → ${s.life} life${s.lethal ? ' <span class="atk-msg"><b>⚠ That is lethal.</b></span>' : ''} <span class="muted">(before tricks and effects)</span>${msg ? `<br><span class="atk-msg">${esc(msg)}</span>` : ''}`; root.append(sum);
    const acts = div('atk-acts'); acts.append(btn(s.list.length ? `Confirm blocks (${s.list.length})` : 'No blocks', 'Declare these blockers (Enter)', () => api.confirm(), 'btn primary'), ...(plan.size ? [btn('Start again', 'Take every blocker back', () => { plan.clear(); sel.clear(); msg = ''; draw(); })] : []), btn('Let the AI block', 'The AI pilot declares the blocks for you', () => ctx.done('ai'))); root.append(acts);
  }
  draw(); return api;
}
