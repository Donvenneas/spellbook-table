// Rules 66 (program Phase 10, quality check): cards that counted as read but did nothing or cost the wrong amount.
//   xLife66      "As an additional cost to cast this spell, pay X life" (Toxic Deluge, Fire Covenant): the caster chooses X
//                (engine.js cast); before, 3 life was paid and X was 0
//   animate66    Animate Dead, Dance of the Dead, Necromancy: the creature card comes back, the card is attached to it, and
//                when it leaves the battlefield that creature's controller sacrifices the creature. Animate Dead and Dance of
//                the Dead could not be cast at all. The creature card is chosen as the ability resolves, like every
//                reanimation in this engine, not as the spell is cast (a known gap).
//   lifeColors66 "Pay life equal to the number of colors in your commanders' color identity" (War Room)
// Applied by overrides.js withOverride in games at rules 66 and later, always on a copy of the reading.
import { registerEffect } from './registry.js';

const ANIMATE = { 'animate dead': { aura: true }, 'dance of the dead': { aura: true, tapped: true }, necromancy: {} };

/** The reading a game at rules 66 plays, or the card itself @param {any} card */
export function refine66(card) {
  const name = String(card?.frontName || card?.name || '').toLowerCase(), text = String(card?.text || '');
  const anim = /** @type {any} */ (ANIMATE)[name];
  const xLife = /as an additional cost to cast (?:this spell|[^,.]+), pay x life/i.test(text);
  const colors = /pay life equal to the number of colors in your commanders?'s? color identity/i.test(text);
  if (!anim && !xLife && !colors) return card;
  /** @type {any} */ const fx = structuredClone(card.fx);
  if (xLife) {
    fx.xLife66 = true;
    if (fx.addCost?.life) fx.addCost = { ...fx.addCost, life: 0 };
    // (Fire Covenant: "among any number of target creatures")
    if (/divided as you choose among any number of target creatures/i.test(text)) fx.spell = fx.spell.map((/** @type {any} */ e) => (e.divided ? { ...e, to: 'target creature' } : e));
  }
  if (colors) fx.abilities = (fx.abilities || []).map((/** @type {any} */ a) => (a.costs?.life === 3 && /color identity/i.test(text) ? { ...a, costs: { ...a.costs, lifeColors66: true } } : a));
  if (anim) {
    // (an Aura only once it is attached: it is cast without an enchant target of its own here)
    fx.type = { ...fx.type, aura: false };
    fx.etb = [{ k: 'animate66', since: 66, tapped: !!anim.tapped, aura: !!anim.aura }];
    fx.animate66 = { aura: !!anim.aura };
    fx.unread = (fx.unread || []).filter((/** @type {string} */ u) => !/sacrifices it\.?$/i.test(u) || /cleanup/i.test(u));
  }
  /** @type {any} */ const v = Object.create(Object.getPrototypeOf(card));
  for (const k of Reflect.ownKeys(card)) Object.defineProperty(v, k, /** @type {PropertyDescriptor} */ (Object.getOwnPropertyDescriptor(card, k)));
  Object.defineProperty(v, 'fx', { value: fx, enumerable: true, writable: true, configurable: true });
  return v;
}

/** A cost with its "life equal to the number of colors" worked out for this player @param {any} p @param {any} c */
export function costNow66(p, c) {
  if (!c?.lifeColors66) return c;
  const cmds = [...(p.commanders || []), ...(p.command || []).filter((/** @type {any} */ o) => o.isCommander).map((/** @type {any} */ o) => o.card)];
  return { ...c, life: new Set(cmds.flatMap(k => k.colorIdentity || [])).size };
}

const dead = (/** @type {any} */ g) => g.alive().flatMap((/** @type {any} */ q) => q.graveyard).filter((/** @type {any} */ o) => o.fx.type.creature);
/** An Aura with "enchant creature card in a graveyard" needs one to be cast (303.4a) @param {any} g @param {any} o */
export const noCorpse66 = (g, o) => g.rules >= 66 && !!o.fx.animate66?.aura && !dead(g).length;

/** The life an AI pays for X: the X that is worth most to it after what the life is worth; 0 = don't cast it
 * @param {any} ai @param {any} g @param {any} p @param {any} o */
export function lifeX66(ai, g, p, o) {
  const top = Math.min(20, p.life - 6);
  let best = { x: 0, s: 0 };
  const prev = ai.xOverride;
  try {
    for (let x = 1; x <= top; x++) {
      ai.xOverride = x;
      const s = o.fx.spell.reduce((/** @type {number} */ a, /** @type {any} */ e) => a + ai.effectValue(g, p, o, e, true), 0) - x * (p.life - x < 12 ? 0.8 : 0.25);
      if (s > best.s + 0.05) best = { x, s };
    }
  } finally { ai.xOverride = prev; }
  return best.x;
}
/** The most life p can pay for X @param {any} g @param {any} p */
export const maxLifeX66 = (g, p) => (g.canPayCosts(p, null, { life: 1 }) ? Math.max(0, p.life - 1) : 0);

registerEffect('animate66', {
  since: 66, describe: () => 'put a creature card from any graveyard onto the battlefield under your control, attached to it; when this leaves, its controller sacrifices the creature',
  async resolve(g, p, src, e) {
    if (src.zone !== 'battlefield') return;
    const [c] = await g.pickCards(p, dead(g), 1, `${g.cn(src)}: choose a creature card to put onto the battlefield`);
    if (c) {
      const from = g.players[c.owner];
      g.move(c, 'battlefield', { under: p.idx, tapped: !!e.tapped });
      g.log(`${g.cn(src)} puts ${g.cn(c)} onto the battlefield from ${g.pn(from)}'s graveyard`, { kind: 'minor' });
    }
    if (c?.zone === 'battlefield') {
      src.attachedTo = c;
      src.fx = { ...src.fx, type: { ...src.fx.type, aura: true } };
      src.animate66 = { iid: c.iid, ts: c.ts };
      g.trigger(c, 'etb');
    } else if (e.aura) { g.move(src, 'graveyard'); g.log(`${g.cn(src)} is put into the graveyard: it enchants nothing`, { kind: 'minor', rule: '704.5m' }); }
  },
  aiWorth(g, p) { const c = p.agent.pickBest(g, dead(g)); return c ? p.agent.value(g, c) + 1 : -100; },
});
registerEffect('sacThat66', {
  since: 66, describe: () => "that creature's controller sacrifices it",
  resolve(g, p, src, e) {
    const c = g.objects.get(e.iid);
    if (c?.zone === 'battlefield' && c.ts === e.ts) g.sacrifice(g.players[c.controller], c, ` (${g.cn(src)} left)`);
  },
  aiWorth: () => 0,
});
