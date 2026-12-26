// Phones and touch (Round 12, fourth study, MANAFOLD-STUDY section W, items 2304 to 2318): tilt to bring cards to life
// (asked once, off under low motion), a grab handle on windows shown as bottom sheets, long press for a card's menu,
// pinch to zoom the close-up, vibration cues, a one-time "turn sideways" hint, and swiping between boards on a narrow
// screen. Presentation only: nothing here answers a question or changes a game. Our own design.

const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const narrow = () => typeof innerWidth === 'number' && innerWidth <= 700;
const lowMotion = () => document.body.classList.contains('calm') || document.body.classList.contains('low-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- (item 2304) tilt
let tiltOn = false;
/** start or stop leaning cards with the device's tilt; returns whether it runs */
export async function setTilt(on) {
  if (!on || typeof DeviceOrientationEvent === 'undefined') { tiltOn = false; document.body.classList.remove('tilt14'); return false; }
  const D = /** @type {any} */ (DeviceOrientationEvent);
  // (iOS asks the person first; elsewhere it just works)
  if (typeof D.requestPermission === 'function') { try { if ((await D.requestPermission()) !== 'granted') return false; } catch { return false; } }
  if (!tiltOn) window.addEventListener('deviceorientation', onTilt);
  tiltOn = true;
  document.body.classList.add('tilt14');
  return true;
}
let tiltFrame = 0;
function onTilt(e) {
  if (!tiltOn || lowMotion() || tiltFrame) return;
  tiltFrame = requestAnimationFrame(() => {
    tiltFrame = 0;
    const x = Math.max(-1, Math.min(1, (e.gamma || 0) / 30)), y = Math.max(-1, Math.min(1, ((e.beta || 0) - 40) / 30));
    document.body.style.setProperty('--tx14', x.toFixed(3));
    document.body.style.setProperty('--ty14', y.toFixed(3));
  });
}
/** whether to offer tilt: a touch device that reports orientation, and the offer not answered yet */
export const canOfferTilt = offers => coarse() && typeof DeviceOrientationEvent !== 'undefined' && !offers?.tilt;

// ---------- (item 2305) grab handles on bottom sheets
/** on narrow screens, every open window gets a handle; dragging it down 120 px closes the window (its own Close) */
export function installSheets() {
  const add = () => {
    if (!narrow()) return;
    for (const card of document.querySelectorAll('.modal:not([hidden]) > .modal-card')) {
      if (card.querySelector(':scope > .sheet-grab14')) continue;
      const h = document.createElement('div');
      h.className = 'sheet-grab14';
      h.setAttribute('aria-hidden', 'true');
      card.prepend(h);
      let y0 = null;
      h.addEventListener('pointerdown', e => { y0 = e.clientY; h.setPointerCapture(e.pointerId); });
      h.addEventListener('pointermove', e => { if (y0 != null) /** @type {HTMLElement} */ (card).style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; });
      h.addEventListener('pointerup', e => {
        const d = y0 == null ? 0 : e.clientY - y0; y0 = null;
        /** @type {HTMLElement} */ (card).style.transform = '';
        if (d > 120) closeModal(/** @type {HTMLElement} */ (card.parentElement));
      });
    }
  };
  new MutationObserver(add).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'], childList: true });
  add();
}
function closeModal(modal) {
  const b = /** @type {HTMLElement | null} */ (modal.querySelector('[id*="Close"], [id*="Cancel"], .dlg-x, [aria-label="Close"]'));
  if (b) b.click(); else modal.hidden = true;
}

// ---------- (item 2312) long press for a card's menu
/** press and hold a card on touch for 550 ms: the same as a right-click on it (its details and actions) */
export function installLongPress() {
  let t = 0, at = null;
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    const card = /** @type {HTMLElement | null} */ (/** @type {any} */ (e.target).closest?.('.card[data-iid]'));
    if (!card) return;
    at = { x: e.clientX, y: e.clientY };
    clearTimeout(t);
    t = setTimeout(() => { card.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: at.x, clientY: at.y })); vibrate(15); }, 550);
  }, true);
  const stop = e => { if (at && e.type === 'pointermove' && Math.hypot(e.clientX - at.x, e.clientY - at.y) < 10) return; clearTimeout(t); at = null; };
  document.addEventListener('pointermove', stop, true);
  document.addEventListener('pointerup', stop, true);
  document.addEventListener('pointercancel', stop, true);
}

// ---------- (item 2311) pinch to zoom a card close-up
/** two fingers on an element matching sel scale it between 1 and 3 */
export function installPinch(sel) {
  const pts = new Map();
  let base = 0, el = null;
  document.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; const t = /** @type {any} */ (e.target).closest?.(sel); if (!t) return; el = t; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 2) { const [a, b] = [...pts.values()]; base = Math.hypot(a.x - b.x, a.y - b.y); } }, true);
  document.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !el) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2 && base) { const [a, b] = [...pts.values()]; const k = Math.max(1, Math.min(3, Math.hypot(a.x - b.x, a.y - b.y) / base)); el.style.setProperty('--pinch14', k.toFixed(2)); el.classList.add('pinched14'); }
  }, true);
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) base = 0; if (!pts.size && el) { const t = el; setTimeout(() => { t.classList.remove('pinched14'); t.style.removeProperty('--pinch14'); }, 1200); el = null; } };
  document.addEventListener('pointerup', up, true);
  document.addEventListener('pointercancel', up, true);
}

// ---------- (item 2313) vibration cues
let buzz = false;
export const setVibrate = on => { buzz = !!on; };
/** a short buzz when vibration cues are on and the device can */
export function vibrate(ms = 40) { if (buzz && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') try { navigator.vibrate(ms); } catch { /* not allowed now */ } }

// ---------- (item 2315) the one-time landscape hint
/** true when a phone held upright should be told once that sideways shows more of the table */
export const wantsLandscapeHint = offers => coarse() && narrow() && innerHeight > innerWidth && !offers?.landscape;

// ---------- (item 2309) swipe between boards on a narrow screen
/** a horizontal swipe on the table scrolls the opponents' strip by one board; dots show where you are */
export function installBoardSwipe(getTable, dots) {
  let x0 = null, y0 = 0;
  document.addEventListener('touchstart', e => { const t = getTable(); if (!t || !narrow() || !t.contains(/** @type {Node} */ (e.target))) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', e => {
    const t = getTable();
    if (x0 == null || !t) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx)) return;
    const strip = /** @type {HTMLElement | null} */ (t.querySelector('.opp-strip14')) || t;
    strip.scrollBy({ left: dx < 0 ? strip.clientWidth * 0.9 : -strip.clientWidth * 0.9, behavior: lowMotion() ? 'auto' : 'smooth' });
    setTimeout(() => dots?.(), 400);
  }, { passive: true });
}
export { coarse, narrow };
