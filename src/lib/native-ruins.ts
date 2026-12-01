// The works of a vanished people (default off, `RUINS.on`). Nobody alive made them and nobody alive knows what they were for. They are an archetype, not Johnstown's real history:
// an organic-economy valley at its height, about 1820 (water and wind, charcoal, draught animals, masonry, turnpikes and canals), just before steam. Where each work stands is read from the
// ground (a river's fall, rock to quarry, a crossing), the seed decides which of the good sites were built on, and how much of each survives is read from what it was made of and how long
// it has stood empty. Each ruin keeps what it was FOR (never shown to the people) apart from what it still PHYSICALLY allows (what the people can find and try). The gap is the exegesis.
// Provenance: every kind is tagged `attested` (worked in the world before about 1830). Anything speculative would be tagged so and kept out of the default catalog.
// Sources (from memory): Wrigley (organic and mineral-energy economies), Malm (water against steam), Hunter (waterpower in the age of steam), Smil (energy and civilization).
import { hash } from './library';

export const RUINS = { on: false, YEARS: 150, GOOD: 0.5, VERSION: 1 };
export type Tag = 'attested' | 'speculative';
/** What a work physically does for whoever can use it, with no word for its purpose. */
export type Afford = 'bears load' | 'spans gap' | 'holds water' | 'leads water' | 'turns' | 'grinds' | 'cuts' | 'shelters' | 'carries wheels' | 'burns hot' | 'stores' | 'raises water';
export interface Kind { id: string; tier: 1 | 2 | 3; tag: Tag; does: string; afford: Afford[]; made: string[]; /** weight of the whole that is stone or ceramic (survives) */ hard: number; /** what it needs: fall of water, a crossing, rock, wood */ needs: ('fall' | 'cross' | 'rock' | 'wood' | 'flat' | 'ore')[]; after?: string }
export const CATALOG: readonly Kind[] = [
  { id: 'weir', tier: 1, tag: 'attested', does: 'raised the river to give the mill a head of water', afford: ['holds water'], made: ['stone', 'timber'], hard: 0.7, needs: ['fall'] },
  { id: 'millrace', tier: 1, tag: 'attested', does: 'led water from the weir to the wheel', afford: ['leads water'], made: ['earth', 'stone'], hard: 0.8, needs: ['fall'], after: 'weir' },
  { id: 'gristmill', tier: 1, tag: 'attested', does: 'ground grain between stones turned by a water wheel', afford: ['turns', 'grinds', 'shelters'], made: ['stone', 'timber', 'iron'], hard: 0.45, needs: ['fall', 'rock'], after: 'millrace' },
  { id: 'sawmill', tier: 1, tag: 'attested', does: 'sawed logs with a blade driven by a water wheel', afford: ['turns', 'cuts', 'shelters'], made: ['timber', 'iron'], hard: 0.1, needs: ['fall', 'wood'], after: 'millrace' },
  { id: 'forge', tier: 1, tag: 'attested', does: 'worked iron under a hammer lifted by a water wheel and blown by water-driven bellows', afford: ['turns', 'burns hot', 'cuts', 'shelters'], made: ['stone', 'timber', 'iron'], hard: 0.55, needs: ['fall', 'ore', 'wood'], after: 'millrace' },
  { id: 'charcoal hearth', tier: 1, tag: 'attested', does: 'burned stacked wood slowly under turf into charcoal for the furnace', afford: ['burns hot'], made: ['earth'], hard: 0.1, needs: ['wood', 'flat'] },
  { id: 'furnace stack', tier: 2, tag: 'attested', does: 'smelted ore in a tall stone stack blown by a water-driven bellows', afford: ['burns hot', 'shelters'], made: ['stone', 'clay'], hard: 0.9, needs: ['rock', 'ore', 'fall', 'wood'], after: 'charcoal hearth' },
  { id: 'arch bridge', tier: 1, tag: 'attested', does: 'carried a road over the river on stone arches', afford: ['spans gap', 'bears load', 'carries wheels'], made: ['stone'], hard: 0.97, needs: ['cross', 'rock'] },
  { id: 'timber bridge', tier: 1, tag: 'attested', does: 'carried a road over the river on timber trusses', afford: ['spans gap', 'carries wheels'], made: ['timber'], hard: 0.05, needs: ['cross', 'wood'] },
  { id: 'turnpike', tier: 1, tag: 'attested', does: 'carried wheeled carts between towns on a drained, metalled road', afford: ['carries wheels', 'bears load'], made: ['stone', 'earth'], hard: 0.6, needs: ['flat'] },
  { id: 'stone house', tier: 1, tag: 'attested', does: 'housed a family under a stone wall and a timber roof', afford: ['shelters', 'burns hot'], made: ['stone', 'timber'], hard: 0.6, needs: ['rock'] },
  { id: 'lime kiln', tier: 1, tag: 'attested', does: 'burned limestone into lime for mortar and for the fields', afford: ['burns hot', 'shelters'], made: ['stone'], hard: 0.9, needs: ['rock', 'wood'] },
  { id: 'well', tier: 1, tag: 'attested', does: 'drew water up from the ground by rope and bucket', afford: ['raises water', 'stores'], made: ['stone'], hard: 0.9, needs: ['flat'] },
];
const byId = new Map(CATALOG.map(k => [k.id, k]));
export const kindOf = (id: string) => byId.get(id);
export type RuinState = 'standing' | 'broken' | 'foundation' | 'buried';
export interface Ruin { id: string; kind: string; tx: number; ty: number; /** 0..1 how much of it remains */ intact: number; state: RuinState; /** the part of the original that is stone or fired earth and is still there */ remains: string[]; /** what it was for. The people never read this. */ did: string; built: number; tag: Tag; version: number; /** which ruin this one served (a mill on its race) */ serves?: string }
/** The ground, as far as siting needs it (the world map satisfies this). */
export interface Ground { w: number; h: number; height: ArrayLike<number>; river: ArrayLike<number>; sea: ArrayLike<number>; acc: ArrayLike<number>; strata: ArrayLike<number>; cover: ArrayLike<number>; covers: readonly string[]; layers: readonly string[] }
const u = (seed: number | string, ...k: (string | number)[]) => (hash(`${seed}:ruin:${k.join(':')}`) % 100000) / 100000;
const WOOD = new Set(['forest', 'boreal', 'rainforest']);
/** What the ground offers at a tile, each 0..1: fall of the river, a crossing, rock, wood, flat ground, ore (iron-bearing rock is read from bedrock and rain, a stand-in the map allows). */
export function siteAt(g: Ground, tx: number, ty: number) {
  const i = ty * g.w + tx, h0 = g.height[i] ?? 0; let drop = 0, near = false, wood = 0, rock = 0, n = 0, lo = 1, hi = 0, width = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = tx + dx, y = ty + dy; if (x < 0 || y < 0 || x >= g.w || y >= g.h) continue; const j = y * g.w + x; n++; const h = g.height[j] ?? 0; lo = Math.min(lo, h); hi = Math.max(hi, h);
    if (g.river[j]) { near = true; if (h0 - h > drop) drop = h0 - h; width++; } if (WOOD.has(g.covers[g.cover[j] ?? 0] ?? '')) wood++; const l = g.layers[g.strata[j] ?? 0]; if (l === 'bedrock' || l === 'orogen' || l === 'gravel') rock++; }
  const flat = 1 - Math.min(1, (hi - lo) * 12);
  return { fall: near ? Math.min(1, drop * 8) : 0, cross: g.river[i] && width >= 3 && width <= 12 ? 1 : 0, rock: rock / Math.max(1, n), wood: wood / Math.max(1, n), flat, ore: rock / Math.max(1, n) > 0.25 ? 0.5 : 0, river: !!g.river[i], sea: !!g.sea[i] };
}
const score = (k: Kind, s: ReturnType<typeof siteAt>) => k.needs.reduce((t, n) => t * (n === 'ore' ? s.ore : s[n as 'fall'] ?? 0), 1);
/** How much of a work is left after `years` empty: stone and fired earth hold, timber and iron go, and the weather takes more from what stands in water or wind. */
export const survival = (k: Kind, years: number, r: number) => Math.max(0, Math.min(1, k.hard * Math.exp(-years / 600) + (1 - k.hard) * Math.exp(-years / 25) * 0.3 + 0.05 * (r - 0.5)));
const stateOf = (x: number): RuinState => x > 0.75 ? 'standing' : x > 0.4 ? 'broken' : x > 0.12 ? 'foundation' : 'buried';
const REMAINS: Record<string, string[]> = { stone: ['dressed stone', 'footings'], timber: ['post holes', 'rotted sills'], earth: ['banks', 'cuts'], iron: ['rust stains', 'pins'], clay: ['fired brick', 'tile'] };
/** Lay out the works of the vanished people on the ground: the best sites for each kind, each built on or not by the seed, each ruined by how long it has stood. Deterministic. */
export function generateRuins(g: Ground, seed: number | string, years: number = RUINS.YEARS, near: readonly { tx: number; ty: number }[] = []): Ruin[] {
  const out: Ruin[] = [], taken = new Set<number>();
  for (const k of [...CATALOG].sort((a, b) => a.tier - b.tier)) {
    const cands: { i: number; s: number }[] = [];
    for (let ty = 2; ty < g.h - 2; ty += 2) for (let tx = 2; tx < g.w - 2; tx += 2) { const i = ty * g.w + tx; if (g.sea[i] || taken.has(i)) continue; const d = near.length ? Math.min(...near.map(n => Math.hypot(n.tx - tx, n.ty - ty))) : 0, s = score(k, siteAt(g, tx, ty)) * (near.length ? Math.exp(-d / 22) : 1) * (0.85 + 0.3 * u(seed, 'jit', k.id, i)); if (s > 0.08) cands.push({ i, s }); }
    cands.sort((a, b) => b.s - a.s || a.i - b.i); const want = Math.max(1, Math.round(Math.min(cands.length, k.id === 'turnpike' ? 40 : k.id === 'stone house' ? 24 : 8) * RUINS.GOOD)), placed: Ruin[] = [];
    for (const c of cands) { if (placed.length >= want) break; const tx = c.i % g.w, ty = Math.floor(c.i / g.w); if (placed.some(p => Math.hypot(p.tx - tx, p.ty - ty) < 5)) continue; if (u(seed, k.id, c.i) > 0.4 + 0.6 * c.s) continue;
      const parent = k.after ? out.filter(o => o.kind === k.after).sort((a, b) => Math.hypot(a.tx - tx, a.ty - ty) - Math.hypot(b.tx - tx, b.ty - ty))[0] : undefined; if (k.after && (!parent || Math.hypot(parent.tx - tx, parent.ty - ty) > 6)) continue;
      const left = survival(k, years, u(seed, 'dec', k.id, c.i)), rem = k.made.flatMap(m => (k.hard > 0.3 || m === 'stone' || m === 'clay' || m === 'earth') ? REMAINS[m] ?? [] : []).slice(0, 3);
      placed.push({ id: `ruin:${k.id}:${tx}:${ty}`, kind: k.id, tx, ty, intact: left, state: stateOf(left), remains: rem, did: k.does, built: -(years + Math.round(u(seed, 'age', k.id, c.i) * 80)), tag: k.tag, version: RUINS.VERSION, ...(parent ? { serves: parent.id } : {}) }); taken.add(c.i); }
    out.push(...placed);
  }
  return out;
}
/** What a ruin still physically allows the people (the original function is not among these). A wheel of timber is gone; the pit, the race and the stones remain. */
export function allowsNow(r: Ruin): Afford[] { const k = kindOf(r.kind); if (!k) return []; const keep = r.state === 'standing' ? k.afford : r.state === 'broken' ? k.afford.filter(a => a !== 'turns' && a !== 'carries wheels') : r.state === 'foundation' ? k.afford.filter(a => ['holds water', 'leads water', 'bears load', 'burns hot'].includes(a)) : []; return keep; }
