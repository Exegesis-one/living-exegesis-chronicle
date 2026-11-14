// Frozen historical contracts; no transition engine, saving or gameplay integration.
import { SURVIVAL_FLOOR } from './civilization-affordance';
import type { PhasePopulation } from './phase-pressure';

export type HistoricalPhaseState = 'sub-sapient' | 'latent' | 'primed' | 'active' | 'ghost';
interface PopulationIdentity { readonly id: string; readonly surplus: number }
export interface SubSapientPopulation extends PopulationIdentity { readonly state: 'sub-sapient' }
export interface LatentPopulation extends PopulationIdentity { readonly state: 'latent' }
/** Evidence identifies an actual retained or maintained surplus-enabling gain, not proximity alone. */
export interface PrimedPopulation extends PopulationIdentity {
  readonly state: 'primed'; readonly primingEvidenceIds: readonly string[];
}
export interface ActivePopulation extends PopulationIdentity { readonly state: 'active' }
/** Former activation and surviving structure require separate records; residue alone is not priming. */
export interface GhostPopulation extends PopulationIdentity {
  readonly state: 'ghost'; readonly activationEvidenceIds: readonly string[];
  readonly residueEvidenceIds: readonly string[]; readonly primingEvidenceIds?: readonly string[];
}
export type HistoricalPhasePopulation = SubSapientPopulation | LatentPopulation | PrimedPopulation | ActivePopulation | GhostPopulation;

function requireEvidence(ids: readonly string[]): void {
  if (!ids.length || ids.some(id => !id.trim()) || new Set(ids).size !== ids.length) {
    throw new Error('Historical state requires distinct nonempty evidence identities');
  }
}

/** Primed and ghost refine energy-limited capability, not new faculties or extra surplus thresholds. */
export function phasePopulationOf(population: HistoricalPhasePopulation): PhasePopulation {
  if (!population.id.trim() || !Number.isFinite(population.surplus)) throw new Error('Invalid phase population');
  if (population.state === 'active' && population.surplus < SURVIVAL_FLOOR) throw new RangeError('Active population is below the boundary');
  if (population.state !== 'active' && population.state !== 'sub-sapient' && population.surplus >= SURVIVAL_FLOOR) throw new RangeError('Energy-limited population is at the active boundary');
  if (population.state === 'primed') requireEvidence(population.primingEvidenceIds);
  if (population.state === 'ghost') {
    requireEvidence(population.activationEvidenceIds);
    requireEvidence(population.residueEvidenceIds);
    if (population.primingEvidenceIds) requireEvidence(population.primingEvidenceIds);
  }
  const primingEvidenceIds = population.state === 'primed' || population.state === 'ghost' ? population.primingEvidenceIds : undefined;
  return { id: population.id, surplus: population.surplus,
    phase: population.state === 'active' || population.state === 'sub-sapient' ? population.state : 'latent',
    ...(primingEvidenceIds ? { primingEvidenceIds: [...primingEvidenceIds] } : {}) };
}