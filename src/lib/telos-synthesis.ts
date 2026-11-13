// Two-way telos (Tony's rule). Hidden per-playthrough calibration, never shown in replay.
// Backward: a few cultural end-functions are drawn from the seed and decomposed into the
// biological capacities they would need. The world's physics (PAV) bends each demand: where the
// medium already does the work (persistent marks, carrying light), less body is demanded; where
// it fights the work, more. Forward: the existing seeded drift weights. Synthesis blends the two
// only as weights over which trait varies next -- the underdetermined choice -- never as traits.
import { hash, rng } from './library';
import type { PlanetaryAffordanceVector } from './planetary-affordance';
import { postGoal } from './caf/narrative-grammar';
import type { Need } from './caf/telos';

/** The terminal telos of every playthrough: a world in which competing theories arise (rival causes for one practice, each held by several, argued between).
 *  What that asks of a body, read off the mechanism in native-philosophy.ts: telling rival reasons needs contact (cohesion) and retained forms (memory);
 *  noticing that one's word does not divide as another's does needs fine sensing and distinct forms made (manipulation); meeting others needs some travel.
 *  These are engine posits; they weight which trait varies, they never add a trait. */
export const THEORY_DEMAND: Partial<Record<TelosKey, number>> = { cohesion: 1, memory: 1, sensing: 0.9, manipulation: 0.9, mobility: 0.4 };
export const TELOS_KEYS = ['ingestion', 'sensing', 'memory', 'manipulation', 'cohesion', 'mobility'] as const;
export type TelosKey = (typeof TELOS_KEYS)[number];
export type TelosWeights = Record<TelosKey, number>;

/** What each testable need asks of a body, as demands on the six trait keys. Engine posits (nothing
 *  from the literature); a need a body cannot serve is not forced, it only weights which trait varies. */
export const NEED_DEMAND: Record<Need, Partial<Record<TelosKey, number>>> = {
  'regular-cycle': { memory: 0.8, cohesion: 0.4 }, 'egg-laying': { cohesion: 0.6 }, 'ordinal-count': { memory: 1, manipulation: 0.5 },
  'shared-building': { manipulation: 1, cohesion: 0.8 }, 'lasting-marks': { manipulation: 0.8, memory: 0.5 }, 'open-fire': { manipulation: 0.9, sensing: 0.4 },
  'seen-signal': { sensing: 1 }, 'heard-signal': { sensing: 0.8, cohesion: 0.5 }, 'lasting-route': { mobility: 0.8, memory: 0.6 },
  'paired-kin': { cohesion: 0.8 }, 'clone-line': { cohesion: 0.4, mobility: 0.3 }, 'varied-ground': {},
};
/** The cultural end-functions of a playthrough are GENERATED, not listed: the narrative grammar
 *  (caf/narrative-grammar.ts: Greimas, Lévi-Strauss, Propp, Todorov, Bremond) posits a few small
 *  stories before any history exists, and each story's needs become demands on the body. */
export interface TelosPlan { goals: string[]; /** Every need the goals rest on. */ needs: Need[]; backward: TelosWeights; forward: TelosWeights; weights: TelosWeights; bends: string[] }

function forwardWeights(seedId: string): TelosWeights {
  const r = rng(hash(`${seedId}:telos:biology`));
  return Object.fromEntries(TELOS_KEYS.map(k => [k, 0.4 + r() * 0.6])) as TelosWeights;
}

export function synthesizeTelos(seedId: string, pav?: PlanetaryAffordanceVector): TelosPlan {
  const forward = forwardWeights(seedId);
  if (!pav) return { goals: [], needs: [], backward: forward, forward, weights: forward, bends: [] };
  const r = rng(hash(`${seedId}:telos:backward`));
  const posted = [0, 1, 2].map(i => postGoal(seedId, i)), goals = ['A people among whom rival accounts of one practice are each held by several and argued between.', ...posted.map(p => p.statement)];
  void r;
  const demand = Object.fromEntries(TELOS_KEYS.map(k => [k, 0])) as TelosWeights;
  // The terminal goal dominates the narrative-grammar stories: it is weighted so that it is about two thirds of the total demand.
  for (const [k, v] of Object.entries(THEORY_DEMAND)) demand[k as TelosKey] += v * 6;
  for (const p of posted) for (const n of p.needs) for (const [k, v] of Object.entries(NEED_DEMAND[n])) demand[k as TelosKey] += v;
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
  return { goals, needs: [...new Set(posted.flatMap(p => p.needs))], backward, forward, weights, bends };
}
