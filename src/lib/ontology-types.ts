// Symbolic contracts, not a second history. Rigidity is Tony's four-tier engine hypothesis.
export type RigidityTier = 100 | 80 | 60 | 30;
export type TeleologicalArchetype = 'steward-debt-payer' | 'pattern-completer' | 'archive-echo' | 'symbiont-weaver' | 'crucible-refiner';
export interface CulturalNode {
  id: string; rigidity: RigidityTier;
  domain: 'physical' | 'biological' | 'material' | 'person' | 'place' | 'practice' | 'experience' | 'interpretation';
  label: string; parentIds: string[]; features: string[]; sourceTick: number;
  sourceIds: string[]; holderId?: string;
  /** Proposals can change; an observed state or received testimony cannot be rewritten. */
  status: 'observed' | 'received' | 'conjecture' | 'proposal';
  values: Record<string, string | number | boolean>;
}
export interface SemanticEdge {
  id: string; personId: string; conceptId: string;
  embodiedRoot: string;
  /** No childhood is inferred for founders; this is their actual first recorded calibration. */
  calibration: string; calibrationStage: 'recorded-learning';
  adultVerification: string; folkEtiology: string;
  sourceIds: string[];
}
export interface OntologyRelation {
  id: string; from: string; to: string;
  kind: 'grounded-in' | 'learned-from' | 'verified-by' | 'explains' | 'disagrees-with' | 'retains-without-reason';
  sourceIds: string[];
}
export interface DivergenceRecord {
  id: string; practiceId: string; ancestralConstraintId: string; originalReason: string;
  relaxedAtTick: number; currentCustom: string;
  kind: 'reason-not-transmitted' | 'material-change'; sourceIds: string[];
  conflictingMemories: { personId: string; heldExplanation: string; sourceIds: string[]; isTraditionalist: boolean }[];
}
export interface RelaxationDecision {
  id: string; nodeId: string; constraintId: string; accepted: boolean; reason: string;
  before: Record<string, string | number | boolean>; after: Record<string, string | number | boolean>;
}
export interface SemanticOntologyGraph {
  version: 1; archetype: TeleologicalArchetype; tick: number;
  nodes: Record<string, CulturalNode>; edges: SemanticEdge[]; relations: OntologyRelation[];
  divergences: DivergenceRecord[]; decisions: RelaxationDecision[];
  pending: { personId: string; conceptId: string; missing: ('verification' | 'etiology')[] }[];
}
export interface SoftCalibration {
  /** Unspecified cultural search preferences, never changes to the established planetary draw. */
  retentionAttention: number; repetitionAttention: number; materialAttention: number;
}