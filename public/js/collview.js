// The collection window's card list (Phase 9): every card you own (or every card there is), searched, filtered and sorted,
// with how many you own, a favorite star, your tags, and the library decks each card is in. Card data comes from the card
// file kept on this PC (bulk.js); without it the list still shows names and counts.
import { esc } from './util.js';
import { loadBulk, loadPrints, searchCards } from './bulk.js';
import { owned, setOwned, ownedNames, marksOf, allMarks, setMarks, readTags, allTags } from './collection.js';

const COLORS = [['W', 'White'], ['U', 'Blue'], ['B', 'Black'], ['R', 'Red'], ['G', 'Green'], ['C', 'Colorless'], ['M', 'Two or more colors']];
const TYPES = ['Creature', 'Instant', 'Sorcery', 'Artifact', 'Enchantment', 'Planeswalker', 'Land', 'Battle'];
const RARE = ['common', 'uncommon', 'rare', 'mythic', 'special', 'bonus'];
const low = (/** @type {string} */ n) => String(n || '').split(' // ')[0].trim().toLowerCase();
export const EMPTY = { q: '', show: 'owned', color: '', type: '', rarity: '', mv: '', set: '', tag: '', sort: 'name' };

/**
 * The cards that fit the filters, sorted. Plain data in and out, so it is tested without a page.
 * @param {any[]} cards @param {typeof EMPTY} f
 * @param {{ own: (n: string) => number, marks: Record<string, any>, usage: Map<string, string[]>, sets?: Map<string, Set<string>> | null }} ctx
 */
export function filterCollection(cards, f, ctx) {
  let list = cards;
  const q = f.q.trim();
  // (the search box takes Scryfall's words, such as t:elf or mv<=2, where the card file has the data; otherwise names)
  if (q) { try { list = searchCards(list, q); } catch { const w = q.toLowerCase().split(/\s+/); list = list.filter(c => w.every(x => c.name.toLowerCase().includes(x))); } }
  const colors = (/** @type {any} */ c) => c.colors || [...new Set((c.card_faces || []).flatMap((/** @type {any} */ x) => x.colors || []))];
  const type = (/** @type {any} */ c) => String(c.type_line || '').split(' // ')[0];
  list = list.filter(c => {
    const n = ctx.own(c.name), m = f.show === 'fav' || f.tag ? marksOf(c.name, ctx.marks) : null;
    if (f.show === 'owned' && !n) return false;
    if (f.show === 'missing' && n) return false;
    if (f.show === 'fav' && !m?.fav) return false;
    if (f.show === 'used' && !ctx.usage.has(low(c.name))) return false;
    if (f.show === 'unused' && (!n || ctx.usage.has(low(c.name)))) return false;
    if (f.tag && !m?.tags.includes(f.tag)) return false;
    if (f.color) { const cs = colors(c); if (f.color === 'C' ? cs.length : f.color === 'M' ? cs.length < 2 : !cs.includes(f.color)) return false; }
    if (f.type && !type(c).includes(f.type)) return false;
    if (f.rarity && c.rarity !== f.rarity) return false;
    if (f.mv !== '') { const v = c.cmc ?? 0; if (f.mv === '7' ? v < 7 : v !== +f.mv) return false; }
    if (f.set && !(ctx.sets ? ctx.sets.get(low(c.name))?.has(f.set) : c.set === f.set)) return false;
    return true;
  });
  const by = (/** @type {any} */ a, /** @type {any} */ b) => a.name.localeCompare(b.name);
  /** @type {Record<string, (a: any, b: any) => number>} */ const SORT = {
    name: by, mv: (a, b) => (a.cmc ?? 0) - (b.cmc ?? 0) || by(a, b), owned: (a, b) => ctx.own(b.name) - ctx.own(a.name) || by(a, b),
    rarity: (a, b) => RARE.indexOf(b.rarity) - RARE.indexOf(a.rarity) || by(a, b), used: (a, b) => (ctx.usage.get(low(b.name))?.length || 0) - (ctx.usage.get(low(a.name))?.length || 0) || by(a, b),
    popular: (a, b) => (a.edhrec_rank ?? 1e9) - (b.edhrec_rank ?? 1e9) || by(a, b),
  };
  return [...list].sort(SORT[f.sort] || by);
}
/** Which library decks hold each card @param {{ name: string, text: string }[]} decks @param {(t: string) => { entries: any[] }} parse */
export function deckUsage(decks, parse) {
  /** @type {Map<string, string[]>} */ const m = new Map();
  for (const d of decks) { let e = []; try { e = parse(d.text).entries; } catch { continue; } for (const n of new Set(e.map(x => low(x.name || x.ident?.name)))) if (n) m.set(n, [...(m.get(n) || []), d.name]); }
  return m;
}

const PER = 60;
/** @type {any[] | null} */ let CARDS = null;
/** @type {Map<string, Set<string>> | null} */ let SETS = null;
let F = { ...EMPTY }, page = 1;
/** @type {Map<string, string[]>} */ let usage = new Map();
/** Draw the list. deps: { el, decks: () => Promise<deck[]>, parse, sets: [{ code, name }], onChange, img } @param {any} deps */
export async function openCollView(deps) {
  const el = /** @type {HTMLElement} */ (deps.el);
  el.innerHTML = '<p class="muted" role="status">Reading the card file…</p>';
  const [bulk, decks] = await Promise.all([CARDS || loadBulk().catch(() => null), deps.decks().catch(() => [])]);
  usage = deckUsage(decks, deps.parse);
  if (bulk) CARDS = /** @type {any[]} */ (bulk).filter((/** @type {any} */ c) => !['art_series', 'token', 'emblem', 'double_faced_token'].includes(c.layout));
  const opt = (/** @type {[string, string][]} */ list, /** @type {string} */ cur) => list.map(([v, l]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const sel = (/** @type {string} */ k, /** @type {string} */ label, /** @type {[string, string][]} */ list) => `<label>${label} <select class="sbracket" data-cf="${k}">${opt(list, /** @type {any} */ (F)[k])}</select></label>`;
  el.innerHTML = `<div class="coll-tools"><input class="input" data-cf="q" value="${esc(F.q)}" aria-label="Search your cards" placeholder="A name, or t:elf, o:draw, mv<=2…" autocomplete="off">
      ${sel('show', 'Show', [['owned', 'Cards you own'], ['all', 'Every card'], ['missing', 'Cards you don\'t own'], ['fav', 'Favorites'], ['used', 'In your decks'], ['unused', 'Owned, in no deck']])}
      ${sel('color', 'Color', [['', 'Any'], .../** @type {[string, string][]} */ (COLORS)])}
      ${sel('type', 'Type', [['', 'Any'], ...TYPES.map(t => /** @type {[string, string]} */ ([t, t]))])}
      ${sel('rarity', 'Rarity', [['', 'Any'], ...RARE.slice(0, 4).map(t => /** @type {[string, string]} */ ([t, t[0].toUpperCase() + t.slice(1)]))])}
      ${sel('mv', 'Mana value', [['', 'Any'], ...[0, 1, 2, 3, 4, 5, 6].map(n => /** @type {[string, string]} */ ([String(n), String(n)])), ['7', '7 or more']])}
      ${sel('set', 'Set', [['', 'Any'], ...deps.sets.map((/** @type {any} */ s) => [s.code, s.name])])}
      ${sel('tag', 'Tag', [['', 'Any'], ...allTags().map(t => /** @type {[string, string]} */ ([t, t]))])}
      ${sel('sort', 'Order', [['name', 'Name'], ['mv', 'Mana value'], ['rarity', 'Rarity'], ['owned', 'Most copies'], ['used', 'Most decks'], ['popular', 'Most played (EDHREC)']])}
      <button class="btn small ghost" data-ca="reset">Clear filters</button></div>
    ${CARDS ? '' : '<p class="muted">The card file isn\'t on this PC yet (Settings, then Updates), so only names and counts are shown.</p>'}
    <p class="muted" id="collCount" role="status"></p><div id="collRows" class="coll-rows"></div><div id="collPages" class="coll-pages"></div>`;
  const rows = () => {
    const own = ownedNames(), names = new Set((CARDS || []).map(c => low(c.name)));
    // (owned cards the card file doesn't know are still listed, by name)
    const all = [...(CARDS || []), ...own.filter(n => !names.has(n)).map(n => ({ name: n, unknown: true }))];
    return filterCollection(all, F, { own: owned, marks: allMarks(), usage, sets: SETS });
  };
  let list = rows();
  const row = (/** @type {any} */ c) => { const n = owned(c.name), m = marksOf(c.name), u = usage.get(low(c.name)) || [], img = c.image_uris?.small || c.card_faces?.[0]?.image_uris?.small; return `<div class="coll-row" data-n="${esc(c.name)}">
      ${img ? `<img src="${esc(deps.img(img))}" alt="" loading="lazy">` : '<span class="coll-noimg" aria-hidden="true"></span>'}
      <div class="coll-main"><b>${esc(c.name)}</b><small class="muted">${esc(c.type_line || (c.unknown ? 'Not in the card file' : ''))}${c.rarity ? ` · ${esc(c.rarity)}` : ''}${c.cmc != null ? ` · mana value ${c.cmc}` : ''}</small>
        ${m.tags.length ? `<span>${m.tags.map(t => `<span class="libtag">${esc(t)}</span>`).join(' ')}</span>` : ''}${u.length ? `<small title="${esc(u.join(', '))}">In ${u.length} deck${u.length === 1 ? '' : 's'}: ${esc(u.slice(0, 3).join(', '))}${u.length > 3 ? '…' : ''}</small>` : ''}</div>
      <div class="coll-acts"><button class="btn small ghost" data-ca="fav" aria-pressed="${m.fav}" aria-label="Favorite: ${esc(c.name)}">${m.fav ? '★' : '☆'}</button>
        <button class="btn small ghost" data-ca="tags">Tags…</button>
        <span class="coll-step"><button class="btn small" data-ca="less" aria-label="One fewer ${esc(c.name)}" ${n ? '' : 'disabled'}>−</button><b class="coll-n" aria-label="${n} owned">${n}</b><button class="btn small" data-ca="more" aria-label="One more ${esc(c.name)}">+</button></span></div></div>`; };
  const draw = () => {
    const pages = Math.max(1, Math.ceil(list.length / PER));
    page = Math.max(1, Math.min(pages, page));
    /** @type {HTMLElement} */ (el.querySelector('#collCount')).textContent = list.length ? `${list.length} card${list.length === 1 ? '' : 's'}${pages > 1 ? `, page ${page} of ${pages}` : ''}` : F.show === 'owned' && !ownedNames().length ? 'No cards yet. Import a list below, or choose "Every card" and press + on the ones you own.' : 'No cards match. Try fewer filters.';
    /** @type {HTMLElement} */ (el.querySelector('#collRows')).innerHTML = list.slice((page - 1) * PER, page * PER).map(row).join('');
    /** @type {HTMLElement} */ (el.querySelector('#collPages')).innerHTML = pages > 1 ? `<button class="btn small" data-ca="prev" ${page > 1 ? '' : 'disabled'}>Previous</button><button class="btn small" data-ca="next" ${page < pages ? '' : 'disabled'}>Next</button>` : '';
  };
  const again = () => { list = rows(); page = 1; draw(); };
  /** @type {any} */ let wait = 0;
  el.oninput = e => { const t = /** @type {HTMLInputElement} */ (e.target); if (t.dataset.cf !== 'q') return; F.q = t.value; clearTimeout(wait); wait = setTimeout(again, 180); };
  el.onchange = async e => {
    const t = /** @type {HTMLSelectElement} */ (e.target), k = t.dataset.cf;
    if (!k || k === 'q') return;
    /** @type {any} */ (F)[k] = t.value;
    // (a card belongs to every set it was printed in: read from the printings file, the first time a set is chosen)
    if (k === 'set' && t.value && !SETS) { /** @type {HTMLElement} */ (el.querySelector('#collCount')).textContent = 'Reading the printings…'; const p = await loadPrints().catch(() => null); if (p) { SETS = new Map(); for (const c of p) { const n = low(c.name), s = SETS.get(n); if (s) s.add(c.set); else SETS.set(n, new Set([c.set])); } } }
    again();
  };
  el.onclick = async e => {
    const b = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (e.target).closest('[data-ca]'));
    if (!b) return;
    const act = b.dataset.ca, r = /** @type {HTMLElement | null} */ (b.closest('.coll-row')), name = r?.dataset.n || '';
    if (act === 'reset') { F = { ...EMPTY }; page = 1; openCollView(deps); return; }
    if (act === 'prev' || act === 'next') { page += act === 'next' ? 1 : -1; draw(); el.querySelector('#collCount')?.scrollIntoView({ block: 'nearest' }); return; }
    if (!r || !name) return;
    if (act === 'fav') setMarks(name, { fav: !marksOf(name).fav });
    else if (act === 'tags') { const t = await deps.ask(`Tags for ${name}, separated by commas`, marksOf(name).tags.join(', ')); if (t == null) return; setMarks(name, { tags: readTags(t) }); }
    else setOwned(name, owned(name) + (act === 'more' ? 1 : -1));
    // (the row stays where it is until the list is filtered again, so clicking twice hits the same card)
    const c = list.find(x => x.name === name);
    if (c) { const tmp = document.createElement('div'); tmp.innerHTML = row(c); const fresh = /** @type {HTMLElement} */ (tmp.firstElementChild); r.replaceWith(fresh); const next = /** @type {HTMLButtonElement | null} */ (fresh.querySelector(`[data-ca="${act}"]`)); (next && !next.disabled ? next : /** @type {HTMLElement} */ (fresh.querySelector('[data-ca="more"]'))).focus(); }
    deps.onChange?.();
  };
  draw();

}
