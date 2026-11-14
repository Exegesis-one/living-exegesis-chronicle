// Developmental Module DAG (Phase 1, instrumentation only; wired into no species generation).
// Doctrine posit: attractors are stable high-traffic basins in a transformation network.
// A species is a path through six developmental tiers, not a trait vector. The PAV never creates a
// module; it only adds log-odds to edges (traffic distortion). All numbers are engine posits.
import type { PlanetaryAffordanceVector as PAV } from './planetary-affordance';

export const TIERS = [
  { id: 'growth', options: ['iterative', 'hierarchical-branching', 'continuous-sheet', 'compartmental-accretion', 'modular-colonial'] },
  { id: 'organization', options: ['radial', 'bilateral', 'distributed', 'networked', 'colonial', 'layered'] },
  { id: 'support', options: ['hydrostatic', 'fibrous', 'strut', 'segmented-shell', 'mineral-composite'] },
  { id: 'transport', options: ['diffusion', 'channel-network', 'pulsing-cavities', 'branching-distribution', 'peristaltic'] },
  { id: 'sensing', options: ['distributed', 'clustered', 'cephalized', 'networked', 'pan-surface'] },
  // Tier 5 stays biological: no tool use (that is culture, emerging later).
  { id: 'manipulation', options: ['tentacular', 'jointed-lever', 'oral-radular', 'whole-body-coiling', 'precision-grasp'] },
] as const;
export type TierId = typeof TIERS[number]['id'];
export const moduleId = (tier: number, opt: string) => `${TIERS[tier]!.id}:${opt}`;

/** Developmental coherence between an earlier chosen module and a later candidate (log-odds).
 *  -Infinity = topologically unreachable. Engine posits, each with its reason. */
const RULES: [string, string, number][] = [
  // cephalization needs a polarized axis
  ['organization:radial', 'sensing:cephalized', -Infinity],
  ['organization:distributed', 'sensing:cephalized', -Infinity],
  ['organization:colonial', 'sensing:cephalized', -Infinity],
  ['organization:bilateral', 'sensing:cephalized', 1.2],
  // levers need rigid support
  ['support:hydrostatic', 'manipulation:jointed-lever', -Infinity],
  ['support:fibrous', 'manipulation:jointed-lever', -1.5],
  ['support:segmented-shell', 'manipulation:jointed-lever', 1.4],
  ['support:strut', 'manipulation:jointed-lever', 1.0],
  ['support:hydrostatic', 'manipulation:tentacular', 1.3],
  // diffusion cannot feed a large rigid frame
  ['transport:diffusion', 'support:strut', -2.0],
  ['transport:diffusion', 'support:mineral-composite', -1.0],
  // growth law -> organization
  ['growth:continuous-sheet', 'organization:layered', 1.2],
  ['growth:modular-colonial', 'organization:colonial', 1.5],
  ['growth:modular-colonial', 'organization:bilateral', -1.5],
  ['growth:iterative', 'organization:bilateral', 0.8],
  ['growth:iterative', 'support:segmented-shell', 1.0],
  ['growth:hierarchical-branching', 'organization:networked', 1.0],
  ['growth:hierarchical-branching', 'transport:branching-distribution', 1.2],
  ['growth:compartmental-accretion', 'support:mineral-composite', 1.0],
  ['organization:networked', 'sensing:networked', 1.0],
  ['organization:radial', 'manipulation:tentacular', 0.8],
  ['organization:distributed', 'sensing:pan-surface', 0.8],
  ['organization:bilateral', 'transport:peristaltic', 0.6],
  ['sensing:cephalized', 'manipulation:precision-grasp', 1.0],
  ['sensing:distributed', 'manipulation:precision-grasp', -1.2],
  ['support:hydrostatic', 'manipulation:whole-body-coiling', 0.8],
];
const RULE = new Map(RULES.map(([a, b, w]) => [`${a}>${b}`, w]));
// Note: transport is chosen after support in traversal order, so diffusion→support rules are read
// symmetrically (pair coherence), never as a causal order.
export function coherence(a: string, b: string): number {
  return RULE.get(`${a}>${b}`) ?? RULE.get(`${b}>${a}`) ?? 0;
}

/** PAV edge distortion: log-odds added to a module. Never adds or removes a module. */
export function pavBias(pav: PAV, mod: string): number {
  let b = 0;
  const d = pav.fluidDensity, m = pav.mineralPrecipitation, f = pav.fluidMedium, r = pav.dissipationRate, e = pav.energyFlux;
  if (mod === 'support:hydrostatic') b += d === 'thin-gaseous' ? -2.5 : d === 'deep-abyssal' || d === 'dense-supercritical' ? 1.2 : 0.3;
  if (mod === 'support:strut' || mod === 'support:fibrous') b += d === 'thin-gaseous' ? 1.0 : 0;
  if (mod === 'support:mineral-composite') b += (m === 'silica-heavy' || m === 'ferrous-alkaline' ? 1.4 : -0.5) + (d === 'deep-abyssal' ? -0.8 : 0) + (f === 'ammoniacal' ? -1.0 : 0);
  if (mod === 'support:segmented-shell') b += m === 'evaporite-brine' ? -0.6 : m === 'carbon-neutral' ? 0.6 : 0.2;
  if (mod === 'transport:peristaltic' || mod === 'transport:pulsing-cavities') b += f === 'viscous-hydrocarbon' ? -1.2 : f === 'aqueous-rapid' ? 0.5 : 0;
  if (mod === 'transport:channel-network' || mod === 'transport:diffusion') b += f === 'viscous-hydrocarbon' ? 0.8 : f === 'vapor-sparse' ? -0.6 : 0;
  if (mod === 'growth:compartmental-accretion') b += r === 'rapid-weathering' ? -1.2 : r === 'glass-static' ? 0.9 : 0;
  if (mod === 'growth:iterative' || mod === 'growth:continuous-sheet') b += r === 'rapid-weathering' ? 0.8 : 0;
  if (mod === 'growth:modular-colonial') b += e === 'chaotic-flaring' ? 0.9 : 0;
  if (mod === 'sensing:pan-surface' || mod === 'sensing:distributed') b += d === 'deep-abyssal' ? 0.9 : 0;
  if (mod === 'sensing:cephalized' || mod === 'sensing:clustered') b += e === 'high-periodic' || e === 'steady-thermal' ? 0.6 : e === 'low-geothermal' ? -0.6 : 0;
  if (mod === 'organization:bilateral') b += d === 'thin-gaseous' || d === 'shallow-marine' ? 0.5 : 0;
  if (mod === 'organization:radial') b += d === 'deep-abyssal' ? 0.6 : 0;
  return b;
}
