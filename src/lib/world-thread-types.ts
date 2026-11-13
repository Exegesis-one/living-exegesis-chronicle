// Additive contracts for the verified micro-slices; no simulation or saved history is created here.
export interface SubstrateProperties {
  readonly hardness: number;
  readonly porosity: number;
  readonly saturation: number;
}
export interface GroundedCamp {
  readonly campId: string;
  readonly schoolId: string;
  readonly siteIds: readonly string[];
  readonly groundAffinity: 'GEOMETRICIST' | 'FLUXIST' | 'VITALIST';
}
export interface UnforcedAnomaly {
  readonly id: string;
  readonly practiceKey: string;
  readonly cellId: number;
  readonly groundSnapshot: SubstrateProperties;
  readonly expectedOutcome: string;
  readonly observedOutcome: string;
  readonly tick: number;
}
export type CouncilOutcomeType = 'ORTHODOX_CONCESSION' | 'SUBVERSIVE_CHECKED' | 'DIALECTICAL_SYNTHESIS' | 'RHETORICAL_BACKFIRE';
export interface CouncilResolution {
  readonly outcome: CouncilOutcomeType;
  readonly citedAnomalyId?: string;
  readonly citedSiteIds?: readonly string[];
  readonly citedGround?: SubstrateProperties;
  readonly emergentCounterform?: string;
  // A proposed work effect, never permission for speech or a council to mutate physics directly.
  readonly groundShift?: Partial<SubstrateProperties>;
}