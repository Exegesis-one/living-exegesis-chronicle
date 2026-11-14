// Spatial PhasePressure telemetry (instrumentation only; wired into no game system).
// Pure read-only projection over caller-supplied located populations: it never assigns phases,
// never changes surplus and never activates anyone. The hop distance is a caller posit, not geography.
import { SURVIVAL_FLOOR } from './civilization-affordance';
import { phasePressureOf, DEFAULT_PHASE_SENSITIVITY, type CivilizationalPhase } from './phase-pressure';

export interface LocatedPopulation { readonly id: string; readonly x: number; readonly y: number; readonly phase: CivilizationalPhase; readonly surplus: number }
export interface BoundaryPoint { readonly x: number; readonly y: number }
export interface PhaseGroupStats { count: number; meanGradient: number; medianBoundaryDistance: number; meanElevationProxy?: never }
export interface WorldHistoricalPotential {
  /** Latent-only sum of exp(-k ΔS) (phase-pressure.ts). */
  phasePressure: number;
  /** Share of latent pressure whose population lies within one hop of an active population. */
  activationAccessibility: number;
  /** Share of latent pressure reachable from any active population through a chain of hops over latents. */
  cascadePotential: number;
}
export interface PhaseGeography {
  hop: number; byPhase: Record<CivilizationalPhase, PhaseGroupStats>;
  latentClarkEvansR: number | null; latentWithinOneHop: number; hairTriggerWithinOneHop: number;
  potential: WorldHistoricalPotential;
}

const median = (xs: number[]) => { if (!xs.length) return NaN; const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]!; };
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/** Clark & Evans (1954) nearest-neighbour ratio: R<1 clustered, R≈1 random, R>1 dispersed. */
export function clarkEvansR(points: readonly { x: number; y: number }[], area: number): number | null {
  if (points.length < 2 || !(area > 0)) return null;
  let sum = 0;
  for (const p of points) { let m = Infinity; for (const q of points) if (q !== p) m = Math.min(m, dist(p, q)); sum += m; }
  return (sum / points.length) / (1 / (2 * Math.sqrt(points.length / area)));
}

export function phaseGeographyOf(pops: readonly LocatedPopulation[], boundaries: readonly BoundaryPoint[], opts: { hop: number; area: number; neighbours?: number; k?: number; hairTriggerDeficit?: number }): PhaseGeography {
  const { hop, area } = opts; const nn = opts.neighbours ?? 6; const k = opts.k ?? DEFAULT_PHASE_SENSITIVITY;
  if (!(hop > 0)) throw new RangeError('hop must be positive');
  const pressure = phasePressureOf(pops.map(p => ({ id: p.id, phase: p.phase, surplus: p.surplus })), k);
  const potentialOf = new Map(pressure.contributions.map(c => [c.id, c.potential]));
  const gradient = pops.map(p => {
    const near = pops.filter(q => q !== p).map(q => ({ q, d: dist(p, q) })).filter(o => o.d > 0).sort((a, b) => a.d - b.d).slice(0, nn);
    return near.length ? near.reduce((s, o) => s + Math.abs(o.q.surplus - p.surplus) / o.d, 0) / near.length : 0;
  });
  const boundaryDistance = pops.map(p => boundaries.reduce((m, b) => Math.min(m, dist(p, b)), Infinity));
  const byPhase = {} as Record<CivilizationalPhase, PhaseGroupStats>;
  for (const phase of ['active', 'latent', 'sub-sapient'] as const) {
    const idx = pops.map((p, i) => p.phase === phase ? i : -1).filter(i => i >= 0);
    byPhase[phase] = { count: idx.length, meanGradient: idx.length ? idx.reduce((s, i) => s + gradient[i]!, 0) / idx.length : NaN, medianBoundaryDistance: median(idx.map(i => boundaryDistance[i]!)) };
  }
  const actives = pops.filter(p => p.phase === 'active'), latents = pops.filter(p => p.phase === 'latent');
  const oneHop = new Set(latents.filter(l => actives.some(a => dist(a, l) <= hop)).map(l => l.id));
  // breadth-first reach over latents, seeded from the one-hop set
  const reach = new Set(oneHop); const queue = [...oneHop];
  while (queue.length) { const id = queue.shift()!; const p = latents.find(l => l.id === id)!;
    for (const l of latents) if (!reach.has(l.id) && dist(l, p) <= hop) { reach.add(l.id); queue.push(l.id); } }
  const total = pressure.worldPhasePressure; const share = (set: Set<string>) => total > 0 ? [...set].reduce((s, id) => s + (potentialOf.get(id) ?? 0), 0) / total : 0;
  const hair = opts.hairTriggerDeficit ?? 0.008;
  return { hop, byPhase, latentClarkEvansR: clarkEvansR(latents, area), latentWithinOneHop: oneHop.size,
    hairTriggerWithinOneHop: latents.filter(l => oneHop.has(l.id) && SURVIVAL_FLOOR - l.surplus <= hair).length,
    potential: { phasePressure: total, activationAccessibility: share(oneHop), cascadePotential: share(reach) } };
}
