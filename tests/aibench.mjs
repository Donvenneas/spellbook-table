// AI benchmark (Phase 5 of the program): how strong the levels and personalities are and how well they decide, over decks of
// seven archetypes (tests/aidecks.mjs). Not a pass/fail suite: numbers for reports. All games are seeded and can be repeated.
//   node tests/aibench.mjs levels [--games 96]      every level against Hard, two against two, sides swapped each second game
//   node tests/aibench.mjs styles [--games 96]      every personality against Balanced, at Hard
//   node tests/aibench.mjs ab --a '{"level":"expert"}' --b '{"level":"hard"}' [--games 96]
//   --watch (the rules checker looks at every step: slow on boards of hundreds of tokens),
//   --seats 2 for duels, --mirror (everybody plays the same deck, so only the pilot counts), --jobs 12 threads, --json FILE, --old (the four levels before 1.117.0), --progress (each game), --decks archetypes|combo|all, --rules N
// Counted for each side: games won, plays the engine refused, wins missed in combat (an attack that beats the best blocks was
// there, and the pilot's own attack beat nobody), mana left unused with a spell worth casting in hand, how often its play is
// the one a full-strength pilot would make on the same board, and milliseconds a decision.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const blank = () => ({ won: 0, refused: 0, plays: 0, missed: 0, lethal: 0, waste: 0, mana: 0, same: 0, asked: 0, ms: 0, decisions: 0, slowest: 0, turns: 0, able: 0, sent: 0, held: 0, deals: 0 });

if (!isMainThread) {
  const { Game } = await import('../public/js/engine.js');
  const { Agent } = await import('../public/js/ai.js');
  const { finishes: sure } = await import('../public/js/combatai.js');
  const { archetypes, combos } = await import('./aidecks.mjs');
  const { watchGame } = await import('../public/js/invariants.js');
  const skill = await import('../public/js/aiskill.js');
  const both = { archetypes: archetypes(), combo: combos() }, pool = workerData.decks === 'combo' ? both.combo : workerData.decks === 'all' ? [...both.archetypes, ...both.combo] : both.archetypes;
  const OLD = { beginner: { noise: 0.35, handicap: 1 }, casual: { noise: 0.15, handicap: 0.75 }, strong: {}, expert: { lookahead: true } };
  // (a game that takes this long is stopped and counted apart: thousands of tokens)
  const LIMIT = workerData.limit * 1000;
  const referee = new Agent('balanced');
  const finishes = (g, p, list) => sure(g, referee, list);
  /** @type {string[]} */ const out0 = [];
  const make = (o, n) => {
    const { level, style = 'balanced', ...rest } = o, a = level && !level.startsWith('old-') ? skill.pilot(style, level) : Object.assign(new Agent(style), OLD[String(level).slice(4)] || {});
    Object.assign(a, rest);
    const timed = (key, after) => { const old = a[key]; a[key] = function (g, ...x) {
      const t0 = performance.now(), end = r => { const d = performance.now() - t0; if (!g.sim) { n.ms += d; n.decisions++; n.slowest = Math.max(n.slowest, d); after?.(g, x, r); } return r; };
      const r = old.call(this, g, ...x); return r && typeof r.then === 'function' ? r.then(end) : end(r);
    }; };
    // (own functions on the pilot are not copied into look-ahead copies: they act on real games only)
    const deal = a.proposeDeal; a.proposeDeal = function (g, p) { const r = deal.call(this, g, p); if (r && !g.sim) n.deals++; return r; };
    timed('declareAttackers', (g, [p], r) => {
      n.turns++; n.able += p.battlefield.filter(o => g.canAttack(o) && g.power(o) > 0).length; n.sent += (r || []).length;
      const ready = p.battlefield.filter(o => g.canAttack(o) && g.power(o) > 0);
      if (!ready.length || !g.opponents(p).some(q => finishes(g, p, ready.map(o => ({ o, target: q.idx }))))) return;
      n.lethal++; if (!finishes(g, p, r || [])) n.missed++;
    });
    timed('declareBlockers');
    const best = a.bestPlay;
    a.bestPlay = function (g, p, phase) {
      if (g.sim) return best.call(this, g, p, phase);
      const t0 = performance.now(), r = best.call(this, g, p, phase), d = performance.now() - t0;
      n.ms += d; n.decisions++; n.slowest = Math.max(n.slowest, d);
      const ref = referee.bestPlay(g, p, phase);
      if (ref) { n.asked++; if (r && (r.why === ref.why || r.key === ref.key)) n.same++; }
      for (const o of r?.opts || (r ? [r] : [])) if (!o.seen16) { const run = o.run; o.seen16 = true; o.run = async () => { const ok = await run(); if (!g.sim) { n.plays++; if (!ok) { n.refused++; if (workerData.watch) out0.push(o.why || o.key || '?'); } } return ok; }; }
      return r;
    };
    const main = a.mainPhase;
    a.mainPhase = async function (g, p, phase) {
      await main.call(this, g, p, phase);
      if (g.sim || phase !== 'main2' || p.lost || g.over) return;
      n.held += g.availableMana(p);
      const left = g.availableMana(p), cast = p.hand.filter(o => o.fx.type.permanent && !o.fx.type.land && (o.card.cmc || 0) > 0 && (o.card.cmc || 0) <= left && !!g.castMode(p, o) && referee.scoreCast(g, p, o, phase) > 2);
      n.mana += p.battlefield.filter(o => o.fx.type.land).length; if (cast.length) n.waste += Math.max(...cast.map(o => o.card.cmc));
    };
    return a;
  };
  parentPort.on('message', async job => {
    if (!job) { parentPort.close(); return; }
    const began = performance.now(), out = { A: blank(), B: blank(), draws: 0, stopped: 0, errors: 0, problems: 0, rounds: 0, why: [] }, { i, a, b, seats, seed, rules, mirror } = job, pair = Math.floor(i / 2);
    const isA = k => (k < seats / 2) === (i % 2 === 0);
    const g = new Game(Array.from({ length: seats }, (_, k) => {
      const d = mirror ? pool[pair % pool.length].deck : pool[(pair + k * (1 + Math.floor(pair / pool.length) % (pool.length - 1 || 1))) % pool.length].deck;
      return { playerName: `P${k + 1}`, deckName: d.deckName, color: '#888', agent: make(isA(k) ? a : b, out[isA(k) ? 'A' : 'B']), commanders: d.commanders, cards: d.cards };
    }), { beat: async () => { if (performance.now() - began > LIMIT) { if (out.stopped) await new Promise(() => {}); out.stopped++; out.why.push(`stopped after ${LIMIT / 1000} s: ${job.name} game ${i}, round ${g.round}, step ${g.steps}, permanents ${g.players.map(p => p.battlefield.length).join('/')}, ${String(g.logEntries.at(-1)?.html).replace(/<[^>]+>/g, '').slice(0, 90)}`); parentPort.postMessage({ job, out }); await new Promise(() => {}); } } }, { seed: seed + pair, noLearning: true, ...(rules ? { rules } : {}) });
    const found = workerData.watch ? watchGame(g) : new Set();
    try { await g.run(); } catch (e) { out.errors++; out.why.push(String(e.stack).split('\n').slice(0, 3).join(' ')); }
    out.problems = found.size; out.rounds = g.round;
    for (const e of g.logEntries) if (/Simulator error/.test(e.html)) { out.errors++; out.why.push(e.html.slice(0, 200)); }
    if (!g.winner) out.draws++; else out[isA(g.winner.idx) ? 'A' : 'B'].won++;
    out.took = performance.now() - began; if (workerData.watch) out.why.push(...out0.splice(0).map(w => `refused: ${w}`));
    parentPort.postMessage({ job, out });
  });
  parentPort.postMessage('ready');
} else {
  const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
  const games = +opt('games', 96), jobs = +opt('jobs', 12), seats = +opt('seats', 4), seed = +opt('seed', 81000), rules = +opt('rules', 0), what = argv[0] || 'levels', only = opt('only', '');
  const old = argv.includes('--old'), base = old ? 'old-strong' : 'hard', levels = old ? ['old-beginner', 'old-casual', 'old-strong', 'old-expert'] : ['beginner', 'easy', 'normal', 'hard', 'expert', 'competitive'];
  const runs = what === 'ab' ? [['A against B', JSON.parse(opt('a', '{}')), JSON.parse(opt('b', '{}'))]]
    : what === 'styles' ? ['aggressive', 'defensive', 'control', 'combo', 'cedh', 'political', 'value', 'casual'].map(s => [s, { style: s, level: base }, { level: base }])
      : levels.map(l => [l, { level: l }, { level: base }]);
  const list = runs.filter(r => !only || only.split(',').includes(r[0])), queue = list.flatMap(([name, a, b]) => Array.from({ length: games }, (_, i) => ({ name, i, a, b, seats, seed, rules, mirror: argv.includes('--mirror') })));
  const total = Object.fromEntries(list.map(([name]) => [name, { A: blank(), B: blank(), draws: 0, stopped: 0, errors: 0, problems: 0, rounds: 0, games: 0, why: [] }])), t0 = Date.now();
  await new Promise(done => {
    let alive = 0;
    for (let k = 0; k < Math.min(jobs, queue.length); k++) {
      const w = new Worker(fileURLToPath(import.meta.url), { workerData: { watch: argv.includes('--watch'), limit: +opt('limit', 40), decks: opt('decks', 'archetypes') } }); alive++;
      w.on('message', m => {
        if (m !== 'ready') { const t = total[m.job.name]; t.games++; t.slow = !t.slow || m.out.took > t.slow[0] ? [m.out.took, m.job.i, m.out.rounds] : t.slow; if (argv.includes('--progress')) console.error(m.job.name, m.job.i, `${(m.out.took / 1000).toFixed(1)} s, round ${m.out.rounds}`); for (const s of ['A', 'B']) for (const x in t[s]) t[s][x] = x === 'slowest' ? Math.max(t[s][x], m.out[s][x]) : t[s][x] + m.out[s][x]; for (const x of ['draws', 'stopped', 'errors', 'problems', 'rounds']) t[x] += m.out[x]; t.why.push(...m.out.why); }
        w.postMessage(queue.shift() || null);
      });
      w.on('error', e => { console.error(e); process.exitCode = 1; }); w.on('exit', () => { if (!--alive) done(null); });
    }
  });
  const pct = (a, b) => (b ? `${(100 * a / b).toFixed(1)}%` : '–');
  console.log(`${games} games each, ${seats} seats, ${opt('decks', 'archetypes')} decks${argv.includes('--mirror') ? ' (the same for everybody)' : ''}, seeds from ${seed}, ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
  console.log('| Pilot | Won | 95% range | Same play as full strength | Combat wins missed | Mana unused | Refused plays | ms a decision (slowest) | Rounds | Errors |\n|---|---|---|---|---|---|---|---|---|---|');
  for (const [name, t] of Object.entries(total)) {
    const n = t.A.won + t.B.won, z = 1.96, ph = n ? t.A.won / n : 0, d = 1 + z * z / n, c = (ph + z * z / (2 * n)) / d, h = z * Math.sqrt(ph * (1 - ph) / n + z * z / (4 * n * n)) / d, s = t.A;
    console.log(`| ${name} | ${pct(s.won, n)} | ${(100 * (c - h)).toFixed(0)}–${(100 * (c + h)).toFixed(0)}% | ${pct(s.same, s.asked)} | ${s.missed} of ${s.lethal} | ${pct(s.waste, s.mana)} | ${s.refused} of ${s.plays} | ${(s.ms / s.decisions).toFixed(1)} (${s.slowest.toFixed(0)}) | ${(t.rounds / t.games).toFixed(1)} | ${t.errors + t.problems}${t.draws ? `, ${t.draws} draws` : ''}${t.stopped ? `, ${t.stopped} stopped` : ''} |`);
    if (t.slow?.[0] > 20000) console.log(`  slowest game: ${(t.slow[0] / 1000).toFixed(0)} s (game ${t.slow[1]}, ${t.slow[2]} rounds)`);
    { const c = {}; for (const w of t.why) c[w] = (c[w] || 0) + 1; for (const [w, k] of Object.entries(c).sort((x, y) => y[1] - x[1]).slice(0, 25)) console.log(`  ! ${k > 1 ? `${k}× ` : ''}${w}`); }
  }
  console.log('\n| Pilot | Able creatures that attack | Mana held up after its turn | Deals offered a game |\n|---|---|---|---|');
  for (const [name, t] of Object.entries(total)) console.log(`| ${name} | ${pct(t.A.sent, t.A.able)} | ${(t.A.held / Math.max(1, t.A.turns)).toFixed(1)} | ${(t.A.deals / t.games).toFixed(1)} |`);
  const file = opt('json', ''); if (file) writeFileSync(file, JSON.stringify(total, null, 1));
}
