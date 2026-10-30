import type { Material } from './livelihood';

export const FUNCTIONAL_NICHES = ['Observation', 'Communication', 'Memory', 'Transit', 'Energy', 'Agriculture', 'Authority', 'Measurement'] as const;
export type FunctionalNiche = typeof FUNCTIONAL_NICHES[number];
export const SENSORY_MEDIA = ['scent', 'sound', 'aerial', 'inscription', 'water', 'mechanical'] as const;
export type SensoryMedium = typeof SENSORY_MEDIA[number];
export type NicheVector = Record<FunctionalNiche, number>;
export type MediaVector = Record<SensoryMedium, number>;
/** Bounded capacities, not callbacks or commands. Installation and paid operation enact them. */
export interface WorldTransform { resourceYield: number; stockSaving: number; tradeReach: number; surveyReach: number; retention: number; coordination: number }
export interface ApparatusPayload {
  name: string; niche: FunctionalNiche; medium: SensoryMedium; material: Material;
  substance: string; process: string; building: string; detail: string;
  dependencies: string[]; efficacy: number; maintenance: number;
  attentionShift: Partial<MediaVector>; worldTransform: WorldTransform;
  pressure: number; attentionBasis: string[];
}
export interface Technology { id: string; name: string; building: string; detail: string; material: Material; gathers?: Material; substance: string; depth: number; parents?: string[]; inventorId: string; tick: number; apparatus?: ApparatusPayload; replicatorId?: string }
export interface ApparatusInstallation { nodeId: string; operatorId: string; buildingId: string; installedTick: number; lastOperationTick?: number; operations: number }
export interface CivilizationMetabolism { lastPulse?: number; lastIntegration?: number; lastEpoch?: number }
export const ZERO_TRANSFORM: WorldTransform = { resourceYield: 0, stockSaving: 0, tradeReach: 0, surveyReach: 0, retention: 0, coordination: 0 };
export const APPARATUS_CAP = 16;
export const PULSE_TICKS = 2;
export const INTEGRATION_TICKS = 12;
export const EPOCH_TICKS = 24;