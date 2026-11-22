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
export type AnomalyKind = 'YIELD_FAILURE' | 'BOUNDARY_TRANSGRESSION' | 'AUTHORITY_BREAKDOWN' | 'GROUND_DIVERGENCE';
/** A comparison, not an event: one held etiology set against a later receipt that its attributed cause cannot accommodate. */
export interface UnforcedAnomaly {
  readonly id: string;
  readonly kind: AnomalyKind;
  readonly etiologyId: string;
  readonly holderId: string;
  readonly practiceKey: string;
  readonly expectation: { readonly causeKind: 'teller' | 'organism' | 'material' | 'finder'; readonly causeId: string };
  readonly contradiction: { readonly receiptId: string; readonly observedSiteId: string; readonly tick: number; readonly success: boolean; readonly outcome: number };
  /** For GROUND_DIVERGENCE: the receipt with the opposite result on other ground. */
  readonly counterReceiptId?: string;
  readonly groundSnapshot?: SubstrateProperties;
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