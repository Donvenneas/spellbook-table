// Real surfaces on the 3D table (FX-ROADMAP section C, 1.125.0): which photographed material lies where. The pictures are CC0,
// from ambientCG (public/assets/register.json); each is a color picture and a map of its bumps and roughness, made by
// tools/assets.mjs. They load when first drawn; until then, on Low, or if a file is missing, the drawn surface stands in.

/** file; wide: how many table pixels one picture covers; tint; bump: how deep; metal: how much of a metal; mean: its usual linear light. @typedef {{ file: string, wide: number, tint: number[], bump: number, metal: number, mean: number }} Surface */
const S = (file, wide, tint, bump, metal, light) => /** @type {Surface} */ ({ file, wide, tint, bump, metal, mean: light ** 2.2 });
export const SURFACES = {
  felt: S('fabric084', 110, [0.32, 0.3, 0.075], 0.55, 0, 0.45), leather: S('leather014', 420, [1.25, 1.1, 1], 1.2, 0, 0.24), walnut: S('wood066', 640, [1.35, 1.2, 1.1], 0.8, 0, 0.23),
  slate: S('rock020', 620, [0.62, 0.66, 0.74], 1.3, 0, 0.3), copper: S('metal047b', 300, [1.7, 1.15, 0.85], 0.9, 1, 0.34), patina: S('metal058c', 340, [0.72, 0.78, 0.7], 0.8, 0.55, 0.66),
  basalt: S('rock035', 420, [1, 1, 1], 1.4, 0, 0.09), snow: S('snow010a', 520, [1, 1, 1], 1.2, 0, 0.9), sand: S('ground097', 460, [1, 1, 1], 1.3, 0, 0.65),
  bark: S('bark013', 150, [1, 1, 1], 1.5, 0, 0.46), parchment: S('paper006', 480, [0.62, 0.55, 0.44], 0.9, 0, 0.55), gold: S('metal048c', 380, [1, 0.86, 0.6], 0.8, 1, 0.87),
};
/** What lies where in each battlefield ('' the hall of the plain skin; the other skins keep their own metal, and all keep it on the playmats' corners): the ground, the rims, and what stands around the table. @type {Record<string, { ground?: string, trim?: string, prop?: string, on?: string[] }>} */
export const PLACED_ON = {
  '': { trim: 'leather' }, forest: { prop: 'bark', on: ['trunk'] }, volcano: { ground: 'basalt', trim: 'copper', prop: 'basalt' }, ice: { ground: 'snow', prop: 'snow', on: ['rock'] },
  dark: { ground: 'basalt', prop: 'slate', on: ['tomb'] }, celestial: { trim: 'gold' }, sea: { ground: 'sand' }, ruins: { ground: 'slate', trim: 'patina', prop: 'slate' },
};
/** What Settings offers for the table's top and the playmats ('' as the battlefield or skin has it). */
export const TABLES = ['', 'walnut', 'slate', 'leather'], MATS = ['', 'felt', 'leather', 'parchment'];

/**
 * The surfaces of this table now. get(url, options) is the picture store's: null until a picture is ready.
 * @param {string} arena @param {string} top @param {string} mat @param {(url: string, o?: any) => { tex: any } | null} get
 */
export function surfacesFor(arena, top, mat, get) {
  const P = PLACED_ON[arena] || {}, one = name => {
    const s = SURFACES[name || '']; if (!s) return null;
    const a = get(`/assets/surfaces/${s.file}.webp`, { repeat: true }), b = get(`/assets/surfaces/${s.file}-map.webp`, { repeat: true, srgb: false });
    return a && b ? { ...s, color: a.tex, map: b.tex } : null;
  };
  const own = one(TABLES.includes(top) ? top : ''), lay = one(MATS.includes(mat) ? mat : '');
  return { ground: own || one(P.ground), own: !!own, mat: lay, trim: one(P.trim), prop: one(P.prop), on: P.on || null };
}
