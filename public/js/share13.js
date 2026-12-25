// Sharing a deck (Round 12, third study, MANAFOLD-STUDY items 2294 and 2295): the list packed into a link (deflated and
// written in URL-safe base64 after "#deck=", so it never reaches a server: the part after # stays in the browser), and
// the deck page drawn as a picture on this PC. Our own design. The link only carries the list's text and name; opening
// it loads the deck like a pasted list.

const b64url = bytes => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64url = str => { const s = atob(String(str).replace(/-/g, '+').replace(/_/g, '/')); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; };
async function pipe(bytes, stream) {
  const out = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}
const MAX_TEXT = 60000;

/** (item 2294) The deck's text and name as a link fragment: "d1." + deflated, or "t1." + plain when deflate is missing */
export async function packDeck(text, name = '', by = '') {
  const json = JSON.stringify({ n: String(name).slice(0, 80), t: String(text).slice(0, MAX_TEXT), ...(by ? { b: String(by).replace(/[\u0000-\u001f<>]/g, ' ').slice(0, 24) } : {}) });
  const bytes = new TextEncoder().encode(json);
  if (typeof CompressionStream === 'function') return `d1.${b64url(await pipe(bytes, new CompressionStream('deflate-raw')))}`;
  return `t1.${b64url(bytes)}`;
}
/** Read a packed deck back; null when it isn't one or is damaged. Untrusted: only text and a name come out. */
export async function unpackDeck(packed) {
  try {
    const m = String(packed || '').match(/^(d1|t1)\.([A-Za-z0-9_-]{4,200000})$/);
    if (!m) return null;
    let bytes = unb64url(m[2]);
    if (m[1] === 'd1') { if (typeof DecompressionStream !== 'function') return null; bytes = await pipe(bytes, new DecompressionStream('deflate-raw')); }
    const j = JSON.parse(new TextDecoder().decode(bytes));
    if (!j || typeof j.t !== 'string') return null;
    return { name: typeof j.n === 'string' ? j.n.replace(/[\u0000-\u001f]/g, ' ').slice(0, 80) : '', text: j.t.slice(0, MAX_TEXT), by: typeof j.b === 'string' ? j.b.replace(/[\u0000-\u001f<>]/g, ' ').slice(0, 24) : '' };
  } catch { return null; }
}
/** The whole link: this page's address with "#deck=…" */
export async function deckLink(text, name, by = '') {
  const base = typeof location !== 'undefined' ? `${location.origin}${location.pathname}` : 'http://localhost:8777/';
  return `${base}#deck=${await packDeck(text, name, by)}`;
}
/** The packed deck in a page address, or '' */
export const deckFromHash = hash => (String(hash || '').match(/(?:^#|&)deck=([^&]+)/) || [])[1] || '';

/**
 * (item 2295) The deck page as a PNG made on this PC: the commander's art (when the picture allows it), the name,
 * bracket, chips, a curve and the roles. Saved as a file; nothing is sent anywhere.
 * @param {{ name: string, cmd: any, bracket: string, chips: string[], curve: number[], count: number, price: number, roles: { label: string, n: number, min: number, max: number }[] }} info
 */
export async function deckPicture(info) {
  const W = 1200, H = 630;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const x = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
  const css = getComputedStyle(document.documentElement);
  const col = (v, d) => css.getPropertyValue(v).trim() || d;
  const bg = col('--bg', 'black'), ink = col('--ink', 'white'), muted = col('--muted', 'gray'), accent = col('--accent', 'goldenrod'), panel = col('--panel', 'dimgray');
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  // the commander's art across the top, when the browser lets us draw it
  const art = info.cmd?.art || info.cmd?.imgNormal;
  if (art) {
    try {
      const img = new Image(); img.crossOrigin = 'anonymous'; img.src = art;
      await img.decode();
      const h = 300, r = Math.max(W / img.width, h / img.height);
      x.globalAlpha = 0.55; x.drawImage(img, (W - img.width * r) / 2, (h - img.height * r) / 2, img.width * r, img.height * r); x.globalAlpha = 1;
      const g = x.createLinearGradient(0, 120, 0, 300); g.addColorStop(0, 'transparent'); g.addColorStop(1, bg); x.fillStyle = g; x.fillRect(0, 0, W, 300);
    } catch { /* no art: the page still draws */ }
  }
  x.fillStyle = ink; x.font = '600 54px Georgia, serif'; x.fillText(info.name || 'A Commander deck', 48, 210, W - 96);
  x.fillStyle = muted; x.font = '24px system-ui, sans-serif';
  x.fillText(`${info.cmd?.name || ''} · ${info.bracket} · ${info.count} cards${info.price ? ` · about $${info.price}` : ''}`, 48, 250, W - 96);
  let cx = 48;
  x.font = '20px system-ui, sans-serif';
  for (const c of info.chips.slice(0, 5)) { const w = x.measureText(c).width + 28; x.fillStyle = panel; x.fillRect(cx, 272, w, 34); x.fillStyle = ink; x.fillText(c, cx + 14, 296); cx += w + 10; }
  // the curve
  const peak = Math.max(1, ...info.curve);
  x.fillStyle = muted; x.fillText('Mana curve', 48, 360);
  info.curve.forEach((n, i) => { const h = (n / peak) * 180; x.fillStyle = accent; x.fillRect(48 + i * 62, 560 - h, 46, h); x.fillStyle = ink; x.fillText(String(n), 60 + i * 62, 552 - h); x.fillStyle = muted; x.fillText(`${i}${i === 7 ? '+' : ''}`, 62 + i * 62, 590); });
  // the roles
  x.fillStyle = muted; x.fillText('Roles against their ranges', 640, 360);
  info.roles.slice(0, 6).forEach((r, i) => {
    const y = 392 + i * 34;
    x.fillStyle = ink; x.fillText(`${r.label}`, 640, y + 18);
    x.fillStyle = panel; x.fillRect(840, y + 4, 280, 16);
    x.fillStyle = accent; x.fillRect(840, y + 4, Math.min(280, (r.n / Math.max(1, r.max * 1.5)) * 280), 16);
    x.fillStyle = ink; x.fillText(`${r.n} (${r.min}–${r.max})`, 1128, y + 18);
  });
  x.fillStyle = muted; x.font = '16px system-ui, sans-serif'; x.fillText('Spellbook Table', W - 170, H - 18);
  const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
  if (!blob) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${(info.name || 'deck').replace(/[^\w -]+/g, '').trim() || 'deck'}.png`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
