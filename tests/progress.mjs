// Progression and collection (Phase 9): statistics, match history, achievements, the collection, deck import and export,
// backup, restore and repair. Browser storage is a stand-in that can be made full; the deck library is a stand-in for
// the server's /api/library.
//   node tests/progress.mjs [name filter]
const LS = new Map();
let full = '';
globalThis.localStorage = /** @type {any} */ ({
  getItem: (/** @type {string} */ k) => (LS.has(k) ? LS.get(k) : null), removeItem: (/** @type {string} */ k) => LS.delete(k),
  setItem: (/** @type {string} */ k, /** @type {string} */ v) => { if (full && k === full) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); LS.set(k, String(v)); },
});
const page = new EventTarget();
globalThis.addEventListener = page.addEventListener.bind(page); globalThis.dispatchEvent = page.dispatchEvent.bind(page);
const DISK = new Map();
globalThis.fetch = /** @type {any} */ (async (/** @type {string} */ u, /** @type {any} */ o = {}) => {
  const name = new URL(u, 'http://x').searchParams.get('name') || '';
  if (o.method === 'POST') { DISK.set(name, o.body); return new Response(JSON.stringify({ name })); }
  if (o.method === 'DELETE') { DISK.delete(name); return new Response('{}'); }
  return new Response(JSON.stringify([...DISK].map(([n, text]) => ({ name: n, text }))));
});
const { store } = await import('../public/js/util.js');
const S = await import('../public/js/stats16.js');
const A = await import('../public/js/achievements.js');
const C = await import('../public/js/collection.js');
const V = await import('../public/js/collview.js');
const B = await import('../public/js/backup.js');
const L = await import('../public/js/library.js');
const P = await import('../public/js/profile16.js');
const { playerLevel } = await import('../public/js/records12.js');
const { BADGE_LIST } = await import('../public/js/progress.js');
const { parseText } = await import('../public/js/decks.js');
const { houseKey } = await import('../public/js/houserules.js');
const { scenario, P: seatOf } = await import('./scenario.mjs');
const { readFileSync, readdirSync } = await import('node:fs');

const only = (process.argv[2] || '').toLowerCase();
let ran = 0, failed = 0;
const test = async (/** @type {string} */ name, /** @type {() => any} */ fn) => {
  if (only && !name.toLowerCase().includes(only)) return;
  ran++; LS.clear(); DISK.clear(); full = ''; C.reloadCollection();
  try { await fn(); console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${/** @type {any} */ (e).stack?.split('\n').slice(0, 3).join('\n       ')}`); }
};
const ok = (/** @type {any} */ c, /** @type {string} */ what) => { if (!c) throw new Error(what); };
const eq = (/** @type {any} */ got, /** @type {any} */ want, /** @type {string} */ what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
const refuses = (/** @type {() => any} */ f, /** @type {RegExp} */ why) => { try { f(); } catch (e) { ok(why.test(/** @type {any} */ (e).message), `refused for another reason: ${/** @type {any} */ (e).message}`); return; } throw new Error(`not refused (${why})`); };
/** A saved game; you sit in seat 0 @param {number} n @param {any} [o] @param {any} [me] @param {any} [foe] */
const game = (n, o = {}, me = {}, foe = {}) => { const won = me.won ?? n % 2 === 0; return { at: 1e12 + n * 1000, id: `g${n}`, rounds: 8, reason: '', winner: won ? 0 : 1, online: false, format: 'commander', level: 'normal', secs: 600, ...o,
  seats: [{ name: 'You', deck: 'Elves', cmd: 'Ezuri, Renegade Leader', you: true, won, place: won ? 1 : 2, spells: 10, dealt: 30, combos: 0, life: 20, lost: '', colors: 'G', cards: ['Llanowar Elves', 'Sol Ring'], ...me }, { name: 'Pilot', deck: 'Goblins', cmd: 'Krenko, Mob Boss', won: !won, place: won ? 2 : 1, spells: 9, dealt: 20, life: 0, lost: '', ...foe }] }; };

// ---------- statistics
await test('Totals: wins, losses, draws, formats, decks, commanders, levels, averages', () => {
  for (let i = 0; i < 6; i++) S.recordHistory(game(i, i > 3 ? { format: 'modern', level: 'expert' } : {}));
  S.recordHistory({ ...game(6, { winner: null }, { won: false, place: null }, { won: false, place: null }) });
  const w = game(7); w.seats[0].you = false; S.recordHistory(w);
  const t = S.totals();
  eq([t.games, t.wins, t.losses, t.draws, t.watched], [7, 3, 3, 1, 1], 'games, wins, losses, draws, watched');
  eq([t.byFormat.commander.games, t.byFormat.modern.games, t.byLevel.expert.wins, t.byDeck.Elves.games, t.byCommander['Ezuri, Renegade Leader'].wins], [5, 2, 1, 7, 3], 'tables');
  eq([t.rounds / t.games, t.secs / t.timed, t.cards['Sol Ring'].games], [8, 600, 7], 'averages and cards');
});
await test('A longer history: games past the limit move into the totals, which stay the same, and the level never falls', () => {
  const all = Array.from({ length: 40 }, (_, i) => game(i, {}, { won: i % 7 < 4 })), whole = S.emptyTotals();
  let level = 0;
  for (const h of all) { S.addGame(whole, h); S.recordHistory(structuredClone(h), 12); const p = playerLevel(S.history(), 0, store(S.OLD)).points; ok(p > level, `points fell: ${level} to ${p}`); level = p; }
  eq(S.history().length, 12, 'kept whole');
  eq(S.totals(), whole, 'totals of 40 games from 12 kept');
  eq(B.checkData(), [], 'nothing to repair');
});
await test('The same game reported twice is counted once', () => { S.recordHistory(game(1)); S.recordHistory(game(1)); eq(S.totals().games, 1, 'games'); });
await test('Storage full while a game moves into the totals: no game is lost or counted twice', () => {
  for (let i = 0; i < 5; i++) S.recordHistory(game(i), 5);
  full = S.OLD; S.recordHistory(game(5), 5); full = '';
  eq(S.totals().games, 6, 'games after the failed write');
  S.recordHistory(game(6), 5);
  eq([S.totals().games, S.history().length], [7, 5], 'and after the next game');
});
await test('Games saved before this version still count, under "Before formats were noted"', () => {
  store(S.HISTORY, [{ at: 1, rounds: 5, winner: 0, online: false, seats: [{ name: 'You', deck: 'Old', cmd: '', place: 1, you: true, spells: 3, dealt: 4 }, { name: 'B', deck: 'X', place: 2 }] }]);
  const t = S.totals(); eq([t.games, t.wins, t.byFormat.unknown.games], [1, 1, 1], 'old entry'); ok(/Before formats were noted/.test(P.statsHtml(t)), 'its row');
});
await test('A real finished game becomes an entry with format, level, spells, cards, colors and how players lost', async () => {
  const g = await scenario([{ hand: ['Lightning Bolt'], battlefield: ['Mountain'] }, { life: 3 }], { format: 'modern' });
  const setup = { seed: 5, startedAt: 9, format: 'modern', strength: 'hard', humans: [0], remote: [], seats: [{ style: 'human' }, { style: 'control' }] };
  const me = seatOf(g, 0), opp = seatOf(g, 1); me.castNames = ['Lightning Bolt']; me.stats.spells = 1;
  g.lose(opp, 'life reached 0'); await g.checkState?.();
  if (!g.winner) g.winner = me;
  const h = S.gameEntry(g, setup, { secs: 61.4, now: 77 });
  eq([h.id, h.format, h.level, h.secs, h.seats[0].you, h.seats[0].won, h.seats[1].won, h.seats[0].cards, h.seats[1].cards], ['5-9', 'modern', 'hard', 61, true, true, false, ['Lightning Bolt'], undefined], 'entry');
  ok(/life/.test(h.seats[1].lost), `lost: ${h.seats[1].lost}`); ok(S.goodEntry(JSON.parse(JSON.stringify(h))), 'readable after saving');
});
await test('A deck named __proto__ or constructor harms nothing', () => {
  S.recordHistory(game(0, {}, { deck: '__proto__' })); S.recordHistory(game(1, {}, { deck: 'constructor' }));
  const t = S.totals(); eq([t.games, t.byDeck.constructor.games, /** @type {any} */ ({}).games], [2, 1, undefined], 'counts');
});

// ---------- achievements
await test('Achievements: ids, groups and names are sound, and apart from the badges', () => {
  const ids = [...A.ACHIEVEMENTS.map(a => a.id), ...BADGE_LIST.map((/** @type {any} */ b) => b.id)];
  eq(new Set(ids).size, ids.length, 'ids used once');
  for (const [g] of A.GROUPS) ok(A.ACHIEVEMENTS.some(a => a.group === g), `nothing in ${g}`);
  ok(A.ACHIEVEMENTS.every(a => A.GROUPS.some(([g]) => g === a.group) && a.need > 0), 'each in a group, with a number to reach');
  eq(A.achievementList().filter(a => a.met).map(a => a.id), [], 'none earned with nothing saved');
});
const reach = /** @type {Record<string, () => void>} */ ({
  'a-first-win': () => S.recordHistory(game(0)), 'a-games-25': () => many(25), 'a-games-100': () => many(100), 'a-streak-5': () => many(5, { won: true }),
  'a-formats-5': () => ['commander', 'modern', 'pauper', 'legacy', 'vintage'].forEach((format, i) => S.recordHistory(game(i, { format }, { won: true }))),
  'a-hard': () => S.recordHistory(game(0, { level: 'expert' })), 'a-damage-40': () => S.recordHistory(game(0, {}, { dealt: 40 })), 'a-damage-1000': () => many(34), 'a-close': () => S.recordHistory(game(0, {}, { life: 5 })),
  'a-poison': () => S.recordHistory(game(0, {}, {}, { lost: 'ten poison counters' })), 'a-cmd-kill': () => S.recordHistory(game(0, {}, {}, { lost: '21 combat damage from Krenko, Mob Boss' })),
  'a-cmd-5': () => [1, 2, 3, 4, 5].forEach(i => S.recordHistory(game(i, {}, { won: true, cmd: `Commander ${i}` }))), 'a-cmd-20': () => many(20),
  'a-deck-1': () => decks(1), 'a-deck-10': () => decks(10), 'a-deck-versions': () => store('ct.libVersions', { A: [1, 2, 3, 4, 5].map(at => ({ at, text: '1 Forest' })) }),
  'a-colors': () => S.recordHistory(game(0, {}, { colors: 'WUBRG' })), 'a-combo': () => S.recordHistory(game(0, {}, { combos: 1 })), 'a-combo-10': () => S.recordHistory(game(0, {}, { combos: 10 })),
  'a-pod': () => S.recordHistory(pod(0, 4)), 'a-pod-10': () => { for (let i = 0; i < 10; i++) S.recordHistory(pod(i, 4)); }, 'a-big': () => S.recordHistory(pod(0, 5)), 'a-online': () => S.recordHistory(game(1, { online: true })),
  'a-col-100': () => own(100), 'a-col-1000': () => own(1000), 'a-col-tag': () => { for (let i = 0; i < 10; i++) C.setMarks(`Card ${i}`, { tags: ['x'] }); },
  'a-learn-all': () => store('ct.tutorial', Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`l${i}`, true]))), 'a-story': () => store('ct.story', Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`s${i}`, true]))), 'a-chal-25': () => store('ct.challenges', { completed: 25 }),
});
function many(/** @type {number} */ n, /** @type {any} */ me = {}) { for (let i = 0; i < n; i++) S.recordHistory(game(i, {}, me)); }
function decks(/** @type {number} */ n) { store('ct.libCount', n); }
function own(/** @type {number} */ n) { for (let i = 0; i < n; i++) C.setOwned(`Card ${i}`, 1); }
function pod(/** @type {number} */ n, /** @type {number} */ seats) { const h = game(n, {}, { won: true }); while (h.seats.length < seats) h.seats.push({ ...h.seats[1], name: `P${h.seats.length}` }); return h; }
for (const a of A.ACHIEVEMENTS) await test(`Achievement ${a.id}: not before its goal, given at it, once`, () => {
  ok(reach[a.id], 'no test for it');
  ok(!A.checkAchievements().length, 'given with nothing done');
  reach[a.id]();
  ok(A.checkAchievements().includes(a.name), `not given: ${JSON.stringify(A.achievementList().find(x => x.id === a.id))}`);
  ok(!A.checkAchievements().length, 'given twice');
});
await test('Losing does not give what only a win should; an earned one survives a cleared history', () => {
  S.recordHistory(game(1, { online: true, level: 'expert' }, { won: false, life: 0, combos: 0 }, { lost: '' }));
  eq(A.checkAchievements(), ['Good Company'], 'given for a lost online game');
  S.clearHistory();
  eq([S.totals().games, A.achievementList().filter(a => a.at).map(a => a.id), A.verifyAchievements()], [0, ['a-online'], ['a-online']], 'after clearing');
});
await test('The lessons and chapters achievements ask for as many as there are', async () => {
  const { LESSONS } = await import('../public/js/tutorial.js');
  eq(A.ACHIEVEMENTS.find(a => a.id === 'a-learn-all')?.need, LESSONS.length, 'lessons');
  const story = await import('../public/js/story.js'), chapters = Object.values(story).find(v => Array.isArray(v) && v.length > 3);
  ok((A.ACHIEVEMENTS.find(a => a.id === 'a-story')?.need || 99) <= (/** @type {any} */ (chapters)?.length || 0), `more chapters asked than there are (${/** @type {any} */ (chapters)?.length})`);
});

// ---------- the collection
await test('Import, change counts, export and import again: the same cards', () => {
  C.importCollection('4 Lightning Bolt\n1 Sol Ring\n2 Fire // Ice');
  C.setOwned('Sol Ring', 3); C.setOwned('Forest', 10); C.setOwned('Lightning Bolt', 0);
  eq([C.owned('Sol Ring'), C.owned('lightning bolt'), C.owned('Fire // Ice')], [3, 0, 2], 'counts');
  const text = C.exportCollection(), before = store('ct.collection').cards;
  C.clearCollection(); eq(C.owned('Sol Ring'), 0, 'cleared');
  C.importCollection(text); eq(Object.entries(store('ct.collection').cards).sort(), Object.entries(before).sort(), 'after the round trip');
});
await test('Counts stay whole and in range whatever is asked', () => {
  eq([C.setOwned('A', -5), C.setOwned('A', 2.9), C.setOwned('A', NaN), C.setOwned('A', 1e9)], [0, 2, 0, 9999], 'counts');
});
await test('A collection that cannot be saved: the one before is kept, and the import says so', () => {
  C.importCollection('4 Lightning Bolt'); full = 'ct.collection';
  refuses(() => C.importCollection('1 Sol Ring'), /could not save/); full = '';
  eq([C.owned('Lightning Bolt'), C.owned('Sol Ring')], [4, 0], 'still the old one');
});
await test('Favorites and tags: kept apart from the counts, tidied, listed', () => {
  C.setMarks('Sol Ring', { fav: true }); C.setMarks('Sol Ring', { tags: C.readTags(' Trade, trade , <b>Foil</b>,, ') });
  eq(C.marksOf('sol ring'), { fav: true, tags: ['trade', 'bFoil/b'] }, 'marks'); eq(C.allTags(), ['bFoil/b', 'trade'], 'all tags');
  C.setMarks('Sol Ring', { fav: false, tags: [] }); eq(store('ct.cardMarks'), {}, 'nothing left behind');
});
const SNAP = JSON.parse(readFileSync(new URL('./cards-snapshot.json', import.meta.url), 'utf8'));
await test('The card list: every filter and order over 3,500 real cards', () => {
  C.setOwned('Sol Ring', 2); C.setOwned('Lightning Bolt', 4); C.setOwned('Llanowar Elves', 1); C.setMarks('Counterspell', { fav: true, tags: ['blue'] });
  const usage = V.deckUsage([{ name: 'Burn', text: '4 Lightning Bolt\n1 Sol Ring' }, { name: 'Bad', text: '' }, { name: 'Rocks', text: '1 Sol Ring' }], t => parseText(t));
  const run = (/** @type {any} */ f) => V.filterCollection(SNAP, { ...V.EMPTY, ...f }, { own: C.owned, marks: C.allMarks(), usage }), names = (/** @type {any} */ f) => run(f).map(c => c.name);
  eq(names({}), ['Lightning Bolt', 'Llanowar Elves', 'Sol Ring'], 'owned');
  eq(names({ sort: 'owned' }), ['Lightning Bolt', 'Sol Ring', 'Llanowar Elves'], 'most copies'); eq(names({ sort: 'used' })[0], 'Sol Ring', 'most decks');
  eq(names({ color: 'R' }), ['Lightning Bolt'], 'red'); eq(names({ color: 'C' }), ['Sol Ring'], 'colorless'); eq(names({ type: 'Creature' }), ['Llanowar Elves'], 'creatures');
  eq(names({ show: 'unused' }), ['Llanowar Elves'], 'in no deck'); eq(names({ show: 'fav' }), ['Counterspell'], 'favorites'); eq(names({ show: 'all', tag: 'blue' }), ['Counterspell'], 'tag'); eq(names({ show: 'used' }), ['Lightning Bolt', 'Sol Ring'], 'in decks');
  eq(run({ show: 'all' }).length, SNAP.length, 'every card'); eq(run({ show: 'missing' }).length, SNAP.length - 3, 'not owned');
  ok(run({ show: 'all', mv: '7' }).length && run({ show: 'all', mv: '7' }).every(c => c.cmc >= 7), 'mana value 7 or more'); ok(run({ show: 'all', rarity: 'mythic' }).every(c => c.rarity === 'mythic'), 'rarity');
  ok(names({ show: 'all', q: 'lightning bolt' }).includes('Lightning Bolt'), 'by name'); ok(run({ show: 'all', q: 't:elf mv<=1' }).every(c => /Elf/.test(c.type_line) && c.cmc <= 1), 'search words');
  eq(V.filterCollection(SNAP, { ...V.EMPTY, set: 'zzz' }, { own: C.owned, marks: {}, usage, sets: new Map([['sol ring', new Set(['zzz'])]]) }).map(c => c.name), ['Sol Ring'], 'any printing in the set');
});

// ---------- decks
await test('Decks: save, new version, copy, export and import again, delete', async () => {
  const text = 'About\nName Elves\nFolder Green\n\nCommander\n1 Ezuri, Renegade Leader\n\nDeck\n1 Llanowar Elves\n10 Forest\n\nSideboard\n1 Naturalize';
  await L.saveDeck('Elves', text); await L.saveDeck('Elves', text.replace('10 Forest', '11 Forest'));
  eq(L.versions('Elves').length, 1, 'earlier version kept');
  const n = await L.saveDeck(L.copyName('Elves', ['Elves']), text, { previous: null }); eq(n, 'Elves copy', 'name of the copy');
  eq([L.copyName('Elves copy', ['Elves', 'Elves copy']), L.copyName('elves', ['ELVES COPY'])], ['Elves copy 2', 'elves copy 2'], 'names of more copies');
  const list = await L.listDecks(), a = parseText(text), b = parseText(list.find((/** @type {any} */ d) => d.name === 'Elves copy').text);
  eq(b, a, 'same cards, commander and sideboard'); eq([list.length, store('ct.libCount'), L.deckMeta(list[1].text).folder], [2, 2, 'Green'], 'library');
  await L.deleteDeck('Elves copy'); eq((await L.listDecks()).map((/** @type {any} */ d) => d.name), ['Elves'], 'after deleting');
  eq(B.badDecks([{ name: 'Fine', text }, { name: 'Empty', text: '' }], t => parseText(t)), ['Empty'], 'decks without cards');
});

// ---------- backup, restore, repair
const fill = () => { many(3); C.setOwned('Sol Ring', 2); C.setMarks('Sol Ring', { fav: true }); store('ct.prefs', { sound: false }); store('ct.houses', [houseKey({ base: 'modern', name: 'Mine', life: 30 })]); A.checkAchievements(); };
await test('Backup and restore on another PC: everything comes back as it was', () => {
  fill(); const before = Object.fromEntries(Object.keys(B.KEEP).map(k => [k, store(k)])), file = JSON.stringify(B.makeBackup([{ name: 'Elves', text: '1 Forest' }], { version: '1' }));
  LS.clear(); C.reloadCollection();
  const b = B.readBackup(file); B.restoreData(b); C.reloadCollection();
  eq([b.changed, b.left, b.decks.length], [false, [], 1], 'read'); eq(Object.fromEntries(Object.keys(B.KEEP).map(k => [k, store(k)])), before, 'saved data'); eq(C.owned('Sol Ring'), 2, 'collection');
});
await test('A backup holds no room keys, unfinished game or card caches', () => {
  for (const k of ['ct.joined', 'ct.tables', 'ct.autosave', 'ct.spellbook']) store(k, { secret: 'zebra' });
  ok(!JSON.stringify(B.makeBackup([])).includes('zebra'), 'found one');
});
await test('Automatic backups: only when something changed, never of an empty profile, offered to an empty one, "before" copies apart', async () => {
  const K = await import('../public/js/keepsafe.js'), sent = /** @type {any[]} */ ([]), real = globalThis.fetch;
  LS.clear(); C.reloadCollection();
  globalThis.fetch = /** @type {any} */ (async (/** @type {string} */ u, /** @type {any} */ o) => { if (o?.method === 'POST') sent.push([u, o.body]); return { ok: up, status: 200, json: async () => [] }; }); let up = true;
  try {
    const none = async () => [], list = [{ name: 'before-2026-01-02-abcd', bytes: 1, modified: '' }, { name: 'auto-2026-01-01-abcd', bytes: 1, modified: '' }];
    store('ct.prefs', { sound: false }); store('ct.challenges', { day: 'x' });
    eq([await K.autoBackup(none), K.backupToOffer(list)?.name, K.backupToOffer([])], ['', 'auto-2026-01-01-abcd', null], 'an empty profile');
    many(2); C.setOwned('Sol Ring', 2);
    eq(K.backupToOffer(list), null, 'nothing is offered over a player\'s own data');
    up = false; eq(await K.autoBackup(none), '', 'the server refused'); up = true;
    const a = await K.autoBackup(none); ok(/^auto-\d{4}-\d\d-\d\d-[a-z0-9]{4}$/.test(a), `name ${a}`);
    eq([await K.autoBackup(none), sent.length], ['', 2], 'nothing changed');
    eq(await K.autoBackup(async () => { throw new Error('away'); }), '', 'a library that can\'t be read is not saved as empty');
    ok(/^before-/.test(await K.autoBackup(none, { kind: 'before', force: true })), 'before a restore'); eq(B.readBackup(sent.at(-1)[1]).changed, false, 'a whole backup');
  } finally { globalThis.fetch = real; }
});
await test('The record of problems: counted, limited, without personal details', async () => {
  const K = await import('../public/js/keepsafe.js'); K.clearErrors();
  K.noteError('error', 'at C:\\Users\\somebody\\x.js by a.b@example.com from 192.168.1.20 /api/room?code=SECRET&seat=1', 5); K.noteError('error', 'at C:\\Users\\somebody\\x.js by a.b@example.com from 192.168.1.20 /api/room?code=SECRET&seat=1', 9);
  const [e] = K.errorList(); eq([e.n, e.first, e.at], [2, 5, 9], 'counted'); ok(!/somebody|example|192|SECRET/.test(e.text), e.text);
  for (let i = 0; i < 90; i++) K.noteError('warning', `w${i}`); eq([K.errorList().length, K.errorList().some(x => x.kind === 'error')], [K.MAX_ERRORS, true], 'an error outlasts warnings'); K.clearErrors(); eq(K.errorList(), [], 'cleared');
});
await test('Bad backup files are refused, with the reason, and change nothing', () => {
  fill(); const was = JSON.stringify([...LS]), good = JSON.stringify(B.makeBackup([]));
  refuses(() => B.readBackup(good.slice(0, 200)), /cut off/); refuses(() => B.readBackup('{"a":1}'), /isn't a Spellbook/); refuses(() => B.readBackup('null'), /isn't a Spellbook/); refuses(() => B.readBackup(good.replace('"v":1', '"v":99')), /newer version/);
  eq(JSON.stringify([...LS]), was, 'saved data');
});
await test('A changed backup: unknown and wrong-typed parts are left out and named', () => {
  const b = /** @type {any} */ (B.makeBackup([{ name: 'A', text: '1 Forest' }])); b.data['ct.autosave'] = { x: 1 }; b.data['ct.history'] = 'nope'; b.data['ct.badges'] = { x: '<img>' }; b.decks.push({ name: 7 });
  const r = B.readBackup(JSON.stringify(b)); eq([r.changed, r.left, r.decks.length], [true, ['ct.autosave', 'ct.history', 'ct.badges', '1 decks'], 1], 'left out');
});
await test('Storage full during a restore: everything goes back as it was', () => {
  fill(); const file = B.readBackup(JSON.stringify(B.makeBackup([]))); store('ct.prefs', { sound: true }); C.setOwned('Sol Ring', 9); const was = Object.fromEntries(Object.keys(B.KEEP).map(k => [k, store(k)]));
  full = 'ct.houses'; refuses(() => B.restoreData(file), /nothing was changed/); full = '';
  eq(Object.fromEntries(Object.keys(B.KEEP).map(k => [k, store(k)])), was, 'saved data');
});
await test('Repair: double and unreadable games, bad counts, totals that do not add up, damaged formats and decks', () => {
  const g = game(1); store(S.HISTORY, [g, g, { at: 'x' }, null, game(2)]); store('ct.collection', { at: 1, cards: { 'Sol Ring': 2, bad: -3, worse: 'x', half: 1.5 } });
  store(S.OLD, { ...S.emptyTotals(), games: 99, wins: 1 }); store('ct.houses', ['house:nonsense?']); store('ct.savedDecks', [{ name: 'A', text: '1 Forest' }, 5]); store('ct.learn', { Good: { games: 2, wins: 1, cards: {} }, Bad: { games: 1, wins: 8, cards: {} } });
  const found = B.checkData(); eq(found.map(x => x.key).sort(), ['ct.collection', 'ct.history', 'ct.houses', 'ct.learn', 'ct.savedDecks', 'ct.statsOld'], 'found');
  eq(store(S.HISTORY).length, 5, 'looking changes nothing');
  B.checkData({ repair: true }); C.reloadCollection();
  eq(B.checkData(), [], 'a second look'); eq([S.history().map(h => h.id), store('ct.collection').cards, S.totals().games, store('ct.savedDecks').length, Object.keys(store('ct.learn'))], [['g2', 'g1'], { 'sol ring': 2, half: 1 }, 3, 1, ['Good']], 'repaired');
  ok(store('ct.repaired').was['ct.history'].length === 5, 'the damaged value is kept once');
});
await test('Everything the game saves is either backed up or left out on purpose', () => {
  const known = new Set([...Object.keys(B.KEEP), ...Object.values(B.SKIP).flat()]), dir = new URL('../public/js/', import.meta.url), missing = new Set();
  for (const f of readdirSync(dir)) if (f.endsWith('.js') && f !== 'uitest.js') for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/['"`](ct\.[A-Za-z][\w.]*)['"`]/g)) if (!known.has(m[1])) missing.add(`${m[1]} (${f})`);
  eq([...missing], [], 'in neither list');
});
await test('A tournament list, a friend tournament draft and other plain values are not taken for damage', () => { store('ct.tourney', 'Elves\nGoblins'); store('ct.cupDraft', [{ name: 'You' }]); store('ct.cupWon', 5); eq(B.checkData(), [], 'found'); });
await test('Sound data is never "repaired"', () => { fill(); eq(B.checkData(), [], 'found'); });
await test('Names in the profile, statistics and achievements are shown as text, never as page code', () => {
  S.recordHistory(game(0, {}, { deck: '<img src=x onerror=1>', cmd: '<b>x</b>', cards: ['<i>c</i>'] }));
  const t = S.totals(), html = P.statsHtml(t) + P.overviewHtml(t, { name: '"><script>', pic: '', level: { level: 1, into: 0, need: 50 }, recent: S.history(), achievements: A.achievementList(), when: () => 'today', img: u => u });
  ok(!/<img src=x|<b>x<|<i>c<|<script/.test(html), 'unescaped name'); ok(html.includes('&lt;img'), 'the name is there');
});

console.log(`Progression: ${ran - failed} of ${ran} passed.`);
process.exit(failed ? 1 : 0);
