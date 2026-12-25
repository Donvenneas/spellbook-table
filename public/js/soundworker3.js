// Works sounds out on another core (sound3.js makes them), so the page never stops for one.
import { render, roomTone } from './sound3.js';
self.onmessage = ({ data }) => {
  const { id, name, take, rate, arena } = data;
  try { const s = arena !== undefined ? roomTone(rate, arena) : render(name, rate, take); /** @type {any} */ (self).postMessage({ id, l: s.l, r: s.r, rate: s.rate }, [s.l.buffer, s.r.buffer]); }
  catch { self.postMessage({ id, failed: true }); }
};
