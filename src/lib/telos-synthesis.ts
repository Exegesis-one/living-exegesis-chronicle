// Two-way telos (Tony's rule). Hidden per-playthrough calibration, never shown in replay.
// Backward: a few cultural end-functions are drawn from the seed and decomposed into the
// biological capacities they would need. The world's physics (PAV) bends each demand: where the
// medium already does the work (persistent marks, carrying light), less body is demanded; where
// it fights the work, more. Forward: the existing seeded drift weights. Synthesis blends the two
// only as weights over which trait varies next -- the underdetermined choice -- never as traits.
import { hash, rng } from './library';
import type { PlanetaryAffordanceVector } from './planetary-affordance';

export const TELOS_KEYS = ['ingestion', 'sensing', 'memory', 'manipulation', 'cohesion', 'mobility'] as const;
export type TelosKey = (typeof TELOS_KEYS)[number];
export type TelosWeights = Record<TelosKey, number>;

/** Cultural end-functions, stated as functions not Earth institutions; carriers stay open. */
export const END_FUNCTIONS: Record<string, Partial<Record<TelosKey, number>>> = {
  'keeping count of owed things': { memory: 1, manipulation: 0.6, cohesion: 0.4 },
  'settling who wronged whom': { memory: 0.9, cohesion: 0.9, sensing: 0.3 },
  'moving together at a shared moment': { cohesion: 1, sensing: 0.7 },
  'shaping matter into kept tools': { manipulation: 1, sensing: 0.5, memory: 0.3 },
  'finding the way back to stores': { mobility: 0.8, memory: 0.8, sensing: 0.4 },
  'raising young who learn by watching': { cohesion: 0.7, memory: 0.6, sensing: 0.6 },
};

export interface TelosPlan { goals: string[]; backward: TelosWeights; forward: TelosWeights; weights: TelosWeights; bends: string[] }

function forwardWeights(seedId: string): TelosWeights {
  const r = rng(hash(`${seedId}:telos:biology`));
  return Object.fromEntries(TELOS_KEYS.map(k => [k, 0.4 + r() * 0.6])) as TelosWeights;
}

export function synthesizeTelos(seedId: string, pav?: PlanetaryAffordanceVector): TelosPlan {
  const forward = forwardWeights(seedId);
  if (!pav) return { goals: [], backward: forward, forward, weights: forward, bends: [] };
  const r = rng(hash(`${seedId}:telos:backward`));
  const pool = Object.keys(END_FUNCTIONS), goals: string[] = [];
  while (goals.length < 3) { const g = pool[Math.floor(r() * pool.length)]!; if (!goals.includes(g)) goals.push(g); }
  const demand = Object.fromEntries(TELOS_KEYS.map(k => [k, 0])) as TelosWeights;
  for (const g of goals) for (const [k, v] of Object.entries(END_FUNCTIONS[g]!)) demand[k as TelosKey] += v!;
  const bends: string[] = [];
  const bend = (k: TelosKey, f: number, why: string) => { demand[k] *= f; bends.push(`${k} ×${f}: ${why}`); };
  if (pav.dissipationRate === 'glass-static' || pav.dissipationRate === 'mineralizing-preservation') bend('memory', 0.75, 'the world keeps marks, so bodies need hold less');
  if (pav.dissipationRate === 'rapid-weathering') bend('memory', 1.25, 'marks wear away, so recall must be carried in bodies');
  if (pav.fluidDensity === 'deep-abyssal') bend('sensing', 1.3, 'little light reaches, so contact and pressure senses must do the work');
  if (pav.fluidDensity === 'dense-supercritical' || pav.fluidMedium === 'viscous-hydrocarbon') bend('mobility', 0.7, 'the medium resists travel, so togetherness must come from staying near');
  if (pav.energyFlux === 'high-periodic') bend('cohesion', 1.2, 'a strong cycle offers shared moments to coordinate on');
  if (pav.energyFlux === 'chaotic-flaring') bend('memory', 1.15, 'unpredictable shocks reward remembering what happened before');
  const max = Math.max(...TELOS_KEYS.map(k => demand[k]), 1e-9);
  // Ingestion is never a cultural demand but remains a metabolic floor.
  const backward = Object.fromEntries(TELOS_KEYS.map(k => [k, 0.3 + 0.7 * (k === 'ingestion' ? 0.5 : demand[k] / max)])) as TelosWeights;
  const weights = Object.fromEntries(TELOS_KEYS.map(k => [k, Math.min(1, 0.5 * forward[k] + 0.5 * backward[k])])) as TelosWeights;
  return { goals, backward, forward, weights, bends };
}
