// Ecological Strategy -> Civilization Affordance (middle layer, instrumentation only; wired into no game
// system). Civilization queries this, never developmental tiers. The sapience vector is kept whole and is
// never collapsed into a scalar: civilization type follows its shape, not its magnitude.
// Frozen contracts/equations: docs/README.md and docs/ontology/equations.md.
// Numerical mappings, atrophy rates and contact cutoffs remain engine posits; successor search is provisional.
// All numbers are engine posits unless a source is named.
import type { PlanetaryAffordanceVector as PAV } from './planetary-affordance';
import { ecologicalStrategyOf, pathParts, type EcologicalStrategy } from './ecological-strategy';

export const DIMS = ['manipulation', 'prediction', 'communication', 'sociality', 'surplus'] as const;
export type Dimension = typeof DIMS[number];
export type SapienceVector = readonly [number, number, number, number, number];
const clamp = (x: number) => Math.max(0.01, Math.min(0.99, x));

export function sapienceVectorOf(path: readonly string[], pav: PAV): SapienceVector {
  const p = pathParts(path); const d = pav.fluidDensity;
  let m = ({ 'precision-grasp': 0.88, 'jointed-lever': 0.68, tentacular: 0.58, 'oral-radular': 0.32, 'whole-body-coiling': 0.18 } as Record<string, number>)[p.manip] ?? 0.3;
  if (p.support === 'strut' || p.support === 'segmented-shell') m += 0.08; else if (p.support === 'mineral-composite') m += 0.04;
  else if (p.support === 'hydrostatic') m += d === 'thin-gaseous' ? -0.15 : d === 'deep-abyssal' || d === 'shallow-marine' ? 0.05 : 0;
  let pr = ({ cephalized: 0.82, networked: 0.65, clustered: 0.48, 'pan-surface': 0.28, distributed: 0.14 } as Record<string, number>)[p.sensing] ?? 0.3;
  if (p.transport === 'branching-distribution') pr += 0.1; else if (p.transport === 'pulsing-cavities') pr += 0.05; else if (p.transport === 'diffusion') pr = Math.min(pr, 0.22);
  if (p.org === 'bilateral') pr += 0.08; else if (p.org === 'radial' || p.org === 'distributed') pr -= 0.1;
  // communication is independent of intelligence and assumes no speech: the medium carries signals
  let c = 0.5 + (d === 'deep-abyssal' || d === 'dense-supercritical' ? 0.25 : d === 'thin-gaseous' ? 0.2 : pav.fluidMedium === 'viscous-hydrocarbon' ? -0.25 : 0);
  c += p.sensing === 'cephalized' || p.sensing === 'clustered' ? 0.12 : p.sensing === 'networked' ? 0.1 : p.sensing === 'pan-surface' ? 0.05 : 0;
  if (p.org === 'colonial' || p.org === 'networked') c += 0.1;
  let s = ({ colonial: 0.92, networked: 0.72, layered: 0.52, bilateral: 0.42, radial: 0.28, distributed: 0.18 } as Record<string, number>)[p.org] ?? 0.3;
  if (p.growth === 'modular-colonial') s = Math.max(s, 0.88); else if (p.growth === 'hierarchical-branching') s += 0.08;
  if (pav.energyFlux === 'chaotic-flaring') s += 0.08;
  // Energetic surplus = capture x transport efficiency - maintenance - environmental stress
  let gross = ({ 'high-periodic': 0.55, 'steady-thermal': 0.44, 'chaotic-flaring': 0.26, 'low-geothermal': 0.12 } as Record<string, number>)[pav.energyFlux]!
    * (({ 'branching-distribution': 1.3, 'pulsing-cavities': 1.1, peristaltic: 0.9, 'channel-network': 0.75, diffusion: 0.35 } as Record<string, number>)[p.transport] ?? 0.8);
  let cost = 0.1 + (p.support === 'mineral-composite' ? 0.08 : 0) + (pav.fluidMedium === 'viscous-hydrocarbon' ? 0.12 : 0) + (d === 'thin-gaseous' && p.support === 'strut' ? 0.05 : 0);
  if (d === 'deep-abyssal') gross = Math.min(gross, 0.18);
  return [clamp(m), clamp(pr), clamp(c), clamp(s), clamp(gross - cost)];
}

/** Retained basin labels/centroids; the cited chat clustering is not independently reproduced here.
 * Labels are descriptive, not creature templates; centroid calibration remains an engine posit. */
export const BASINS = {
  'memory-keeper': [0.33, 0.68, 0.81, 0.67, 0.22],
  'swarm-constructor': [0.71, 0.31, 0.77, 0.85, 0.11],
  'deepcraft-hermit': [0.73, 0.22, 0.74, 0.33, 0.09],
  'balanced-tool-weaver': [0.76, 0.69, 0.75, 0.52, 0.24],
  'oceanic-resonator': [0.28, 0.23, 0.77, 0.34, 0.10],
  'colonial-mat': [0.28, 0.25, 0.79, 0.87, 0.10],
} as const satisfies Record<string, SapienceVector>;
export type CivilizationalBasin = keyof typeof BASINS | 'collapse';
export const SURVIVAL_FLOOR = 0.04;
export function basinOf(v: SapienceVector): CivilizationalBasin {
  if (v[4] < SURVIVAL_FLOOR) return 'collapse';
  let best: CivilizationalBasin = 'colonial-mat', bd = Infinity;
  for (const [k, c] of Object.entries(BASINS)) { const dd = c.reduce((a, x, i) => a + (x - v[i]!) ** 2, 0); if (dd < bd) { bd = dd; best = k as CivilizationalBasin; } }
  return best;
}

export interface Institution { kind: 'amplifier' | 'prosthetic'; dimension: Dimension; /** for prosthetics: the apex it is built from */ builtFrom?: Dimension }
export interface CivilizationSignature {
  vector: SapienceVector; apexes: [Dimension, Dimension]; bottlenecks: [Dimension, Dimension];
  amplifiers: Institution[]; prosthetics: Institution[]; basin: CivilizationalBasin; ecology: EcologicalStrategy;
}
/** Ranks dimensions; ties break by DIMS order so the result is deterministic. */
const ranked = (v: SapienceVector) => DIMS.map((d, i) => ({ d, x: v[i]! })).sort((a, b) => b.x - a.x || DIMS.indexOf(a.d) - DIMS.indexOf(b.d)).map(r => r.d);
export function signatureOf(path: readonly string[], pav: PAV): CivilizationSignature {
  const vector = sapienceVectorOf(path, pav); const r = ranked(vector);
  const apexes: [Dimension, Dimension] = [r[0]!, r[1]!]; const bottlenecks: [Dimension, Dimension] = [r[4]!, r[3]!];
  // a prosthetic cannot be built from nothing: it is built from the primary apex
  return { vector, apexes, bottlenecks, basin: basinOf(vector), ecology: ecologicalStrategyOf(path, pav),
    amplifiers: apexes.map(dimension => ({ kind: 'amplifier' as const, dimension })),
    prosthetics: bottlenecks.map(dimension => ({ kind: 'prosthetic' as const, dimension, builtFrom: apexes[0] })) };
}

export type ContactRegime = 'symbiosis' | 'cargo-cult-client' | 'cargo-cult-patron' | 'mirror-indifference';
export interface ContactAffordance { reliefReceived: number; reliefOffered: number; complementarity: number; regime: ContactRegime }
/** What `self` lacks that `other` has, weighted by how deep the lack is. Trade is bottleneck relief, not goods. */
export const relief = (self: SapienceVector, other: SapienceVector) => self.reduce((a, x, i) => {
  const offered = other[i];
  return offered === undefined ? a : a + Math.max(0, offered - x) * (1 - x);
}, 0);
// Thresholds are provisional; Tony asked to discover them empirically later.
export function evaluateContact(a: SapienceVector, b: SapienceVector): ContactAffordance {
  const reliefReceived = relief(a, b), reliefOffered = relief(b, a), complementarity = reliefReceived + reliefOffered;
  const regime: ContactRegime = complementarity < 0.25 ? 'mirror-indifference'
    : reliefReceived > 3 * reliefOffered ? 'cargo-cult-client' : reliefOffered > 3 * reliefReceived ? 'cargo-cult-patron' : 'symbiosis';
  return { reliefReceived, reliefOffered, complementarity, regime };
}

/** Frozen atrophy hierarchy: native half-life (generations) of a capacity replaced by a prosthetic.
 *  Learned craft dies fastest, learned models next, embodied habits persist, biological topology barely moves.
 *  Surplus never atrophies; it ratchets (institutions expand to consume it). */
export const ATROPHY_HALF_LIFE = { manipulation: 4, prediction: 18, communication: 65, sociality: 600 } as const;
const ATROPHY_FLOOR = { manipulation: 0.01, prediction: 0.01, communication: 0.1, sociality: 0.2 } as const;
export const SURPLUS_RATCHET = { perGeneration: 0.015, ceiling: 2.5 };
export function nativeRetention(dim: Exclude<Dimension, 'surplus'>, generations: number): number {
  const f = ATROPHY_FLOOR[dim]; return f + (1 - f) * Math.exp(-Math.LN2 / ATROPHY_HALF_LIFE[dim] * generations);
}
export const surplusObligation = (generations: number) => Math.min(SURPLUS_RATCHET.ceiling, 1 + SURPLUS_RATCHET.perGeneration * generations);
/** Replacement prosthetics kill the native skill; overlay prosthetics sit on a living substrate. */
export const prostheticClass = (dim: Dimension) => dim === 'manipulation' || dim === 'prediction' ? 'replacement' : dim === 'surplus' ? 'ratchet' : 'overlay';

export interface ImportedProsthetic {
  sourceBasin: CivilizationalBasin; targetBasin: CivilizationalBasin; relievedDimension: Dimension;
  capacity: number; dependencyLevel: number; generationsEmbedded: number;
  nativeAtrophy: number; phase: 'foreign-marvel' | 'vital-dependency' | 'assimilated-orthodoxy';
  recoverability: Record<Dimension, number>;
}
export function importProsthetic(target: SapienceVector, source: SapienceVector, dim: Dimension, generations: number, dependency = 0.85): ImportedProsthetic {
  const i = DIMS.indexOf(dim);
  const nativeAtrophy = dim === 'surplus' ? 0 : 1 - nativeRetention(dim, generations * dependency / 0.85);
  const recoverability = Object.fromEntries(DIMS.map((d, k) => [d, d === dim ? target[k]! * (1 - nativeAtrophy) : target[k]!])) as Record<Dimension, number>;
  return { sourceBasin: basinOf(source), targetBasin: basinOf(target), relievedDimension: dim,
    capacity: Math.max(0, source[i]! - target[i]!), dependencyLevel: dependency, generationsEmbedded: generations, nativeAtrophy,
    phase: generations < 10 ? 'foreign-marvel' : generations < 50 ? 'vital-dependency' : 'assimilated-orthodoxy', recoverability };
}

export type ShockClass = 'apex' | 'prosthetic' | 'surplus';
/** Shock outcome classes: apex loss -> basin transition, prosthetic loss -> crisis, energy loss -> cliff. */
export function shockOutcome(before: SapienceVector, after: SapienceVector): 'retained' | 'escaped' | 'collapsed' {
  const a = basinOf(after); return a === 'collapse' ? 'collapsed' : a === basinOf(before) ? 'retained' : 'escaped';
}

/** EXPERIMENTAL successor search: after amputation, pressure routes into surviving capacity. Returns every
 *  candidate medium scored by residual strength, not a fixed taxonomy, so a successor can itself be amputated
 *  and searched again (prosthetics generating prosthetics). */
export function searchSuccessor(p: ImportedProsthetic): { medium: Dimension; strength: number }[] {
  return DIMS.filter(d => d !== p.relievedDimension && d !== 'surplus').map(d => ({ medium: d, strength: p.recoverability[d] * (1 - p.recoverability[p.relievedDimension]) }))
    .sort((a, b) => b.strength - a.strength);
}
