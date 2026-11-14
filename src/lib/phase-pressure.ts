// World projection only; no activation, history writes, AI, randomness or game wiring.
// Tony's hypothesis (2026-11-14): latent activation potential is exp(-k * deficit).
// k is a calibration assumption, not a measured physical constant or an event probability.
import { SURVIVAL_FLOOR } from './civilization-affordance';

export type CivilizationalPhase = 'sub-sapient' | 'latent' | 'active';
export interface PhasePopulation {
  readonly id: string;
  readonly phase: CivilizationalPhase;
  /** Net surplus in the same units as SURVIVAL_FLOOR; negative values remain meaningful. */
  readonly surplus: number;
  /** Recorded surplus-enabling gains. Missing evidence means passive; adjacency is not priming. */
  readonly primingEvidenceIds?: readonly string[];
}
// Provisional e-folding distance of 0.01 surplus; callers can audit alternative scales.
export const DEFAULT_PHASE_SENSITIVITY = 100;

function checkSensitivity(k: number): void {
  if (!Number.isFinite(k) || k <= 0) throw new RangeError('Phase sensitivity must be finite and positive');
}

export function activationPotential(population: PhasePopulation, k = DEFAULT_PHASE_SENSITIVITY): number {
  checkSensitivity(k);
  if (!Number.isFinite(population.surplus)) throw new RangeError('Surplus must be finite');
  if (population.phase === 'active' && population.surplus < SURVIVAL_FLOOR) throw new RangeError('Active population is below the surplus boundary');
  if (population.primingEvidenceIds && (!population.primingEvidenceIds.length || population.primingEvidenceIds.some(id => !id.trim()) || new Set(population.primingEvidenceIds).size !== population.primingEvidenceIds.length)) throw new Error('Priming requires distinct nonempty evidence identities');
  if (population.phase !== 'latent') return 0;
  if (population.surplus >= SURVIVAL_FLOOR) throw new RangeError('Latent population is already at the active surplus boundary');
  return Math.exp(-k * (SURVIVAL_FLOOR - population.surplus));
}

export interface PhasePressureTelemetry {
  readonly boundary: number;
  readonly sensitivity: number;
  /** Extensive pressure: adding a distinct latent population adds its potential. */
  readonly worldPhasePressure: number;
  readonly passivePressure: number;
  readonly primedPressure: number;
  readonly primedRatio: number;
  /** Intensive companion, not a replacement for the requested sum. */
  readonly meanActivationPotential: number;
  readonly latentCount: number;
  readonly contributions: readonly { id: string; surplus: number; deficit: number; potential: number; primed: boolean }[];
}

export function phasePressureOf(populations: readonly PhasePopulation[], k = DEFAULT_PHASE_SENSITIVITY): PhasePressureTelemetry {
  checkSensitivity(k);
  const seen = new Set<string>();
  const contributions: { id: string; surplus: number; deficit: number; potential: number; primed: boolean }[] = [];
  for (const population of populations) {
    if (!population.id || seen.has(population.id)) throw new Error('PhasePressure requires distinct nonempty population identities');
    seen.add(population.id);
    const potential = activationPotential(population, k);
    if (population.phase === 'latent') contributions.push({ id: population.id, surplus: population.surplus, deficit: SURVIVAL_FLOOR - population.surplus, potential, primed: Boolean(population.primingEvidenceIds?.length) });
  }
  const passivePressure = contributions.reduce((sum, row) => sum + (row.primed ? 0 : row.potential), 0);
  const primedPressure = contributions.reduce((sum, row) => sum + (row.primed ? row.potential : 0), 0);
  const worldPhasePressure = passivePressure + primedPressure;
  return { boundary: SURVIVAL_FLOOR, sensitivity: k, worldPhasePressure,
    passivePressure, primedPressure, primedRatio: worldPhasePressure ? primedPressure / worldPhasePressure : 0,
    meanActivationPotential: contributions.length ? worldPhasePressure / contributions.length : 0,
    latentCount: contributions.length, contributions };
}