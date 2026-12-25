// A friend's page and the host, over a connection that may lose, delay or repeat messages (Round 15, Phase 6).
// remote.js draws what this holds; tests/netstress.mjs runs the same code against bad connections.
//   call(action, options, more) sends one request (/api/room/<action>) and gives its Response, or throws
// The page asks for its view about twice a second. It says which view it has, and an unchanged one isn't sent again.
// An answer is sent until the host has taken it (its question goes away): sending it twice does no harm, because the
// first answer to a question is the one that counts.
export class SeatLink {
  constructor(call, { now = () => Date.now(), again = 1000, settled = 4000 } = {}) {
    this.call = call; this.now = now; this.again = again; this.settled = settled;
    /** @type {any} the seat's view of the table, as last sent by the host */ this.state = null;
    /** @type {any} the question waiting for this seat */ this.question = null;
    /** @type {{ id: string, a: any, at: number, ok: boolean, tries: number } | null} */ this.sent = null;
    this.ver = 0; this.rev = 0; this.older = 0; this.fails = 0; this.lostAt = 0;
    /** @type {number} seconds since the host's own page last looked in (-1: unknown) */ this.host = -1;
  }
  // One look at the host. ok: it answered; back: the connection had been lost; fresh: a new view arrived
  async poll() {
    try {
      const r = await this.call('view', {}, `&have=${this.ver}`);
      const data = await r.json().catch(() => ({ error: 'the connection to the host is down' }));
      if (!r.ok) throw new Error(data.error || String(r.status));
      const back = !!this.lostAt;
      this.lostAt = 0; this.fails = 0;
      this.host = data.host ?? -1;
      // A view older than the one on screen is dropped: views carry a revision number that only goes up. Unless it keeps
      // coming: then the game has a new host page, whose clock is behind
      const old = data.state?.rev && this.rev && data.state.rev < this.rev;
      this.older = old ? this.older + 1 : 0;
      const fresh = !!data.state && (!old || this.older > 4);
      if (fresh) { this.state = data.state; this.rev = data.state.rev || 0; this.ver = data.ver || 0; }
      this.question = data.question;
      if (this.sent && this.question?.id !== this.sent.id) this.sent = null;
      if (this.sent && this.now() - this.sent.at > (this.sent.ok ? this.settled : this.again)) this.deliver();
      return { ok: true, back, fresh, undoReply: data.undoReply, error: '' };
    } catch (e) {
      this.fails++;
      this.lostAt ||= this.now();
      return { ok: false, back: false, fresh: false, undoReply: null, error: e?.name === 'TimeoutError' ? 'no answer' : e?.message || 'connection lost' };
    }
  }
  // Each failure waits a little longer before the next look, up to 5 seconds
  get wait() { return Math.min(5000, 600 * (1 + this.fails)); }
  answer(id, a) { this.sent = { id, a, at: 0, ok: false, tries: 0 }; return this.deliver(); }
  async deliver() {
    const s = this.sent;
    if (!s) return;
    s.at = this.now(); s.tries++;
    try {
      const r = await this.call('answer', { method: 'POST', body: JSON.stringify({ id: s.id, ...s.a }) });
      s.ok = r.ok || r.status === 409;   // (409: the host has moved on; the next look says so)
    } catch { s.ok = false; }
  }
}
