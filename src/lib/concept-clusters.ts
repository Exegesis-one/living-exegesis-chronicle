// Relational architecture, not a story template. No state, text or history is authored here.
export type RelationKind = 'depends_on' | 'opposes' | 'owes' | 'limits' | 'transmits' | 'succeeds' | 'embodies';
export interface ConceptNode { readonly id: string; readonly role: string }
export interface ConceptRelation { readonly from: string; readonly to: string; readonly kind: RelationKind }
export interface ConceptCluster {
  readonly id: string;
  readonly nodes: readonly ConceptNode[];
  readonly relations: readonly ConceptRelation[];
}
const dyad = (id: string, a: string, b: string, kind: RelationKind): ConceptCluster => ({
  id, nodes: [{ id: 'a', role: a }, { id: 'b', role: b }], relations: [{ from: 'a', to: 'b', kind }],
});
const triad = (id: string, a: string, b: string, c: string, first: RelationKind, second: RelationKind): ConceptCluster => ({
  id, nodes: [{ id: 'a', role: a }, { id: 'b', role: b }, { id: 'c', role: c }],
  relations: [{ from: 'a', to: 'b', kind: first }, { from: 'b', to: 'c', kind: second }],
});
/** A deliberately small test vocabulary; cardinality is not a theory of all narratives. */
export const CONCEPT_CLUSTERS: readonly ConceptCluster[] = [
  dyad('home-exile', 'home', 'exile', 'opposes'),
  dyad('order-dissolution', 'order', 'dissolution', 'opposes'),
  dyad('debt-release', 'debt', 'release', 'limits'),
  dyad('threshold-sanctuary', 'threshold', 'sanctuary', 'limits'),
  dyad('memory-erasure', 'memory', 'erasure', 'opposes'),
  dyad('striver-force', 'striver', 'unmasterable force', 'opposes'),
  dyad('parent-child', 'child', 'parent', 'depends_on'),
  dyad('known-unknown', 'known', 'unknown', 'limits'),
  dyad('builder-decay', 'builder', 'decay', 'opposes'),
  dyad('authority-conscience', 'authority', 'conscience', 'opposes'),
  triad('source-embodiment-transmission', 'source', 'embodiment', 'transmission', 'embodies', 'transmits'),
  triad('founder-successor-institution', 'successor', 'founder', 'institution', 'succeeds', 'embodies'),
  triad('power-correction-capture', 'correction', 'power', 'new authority', 'opposes', 'succeeds'),
  triad('wound-memory-custom', 'wound', 'memory', 'custom', 'transmits', 'embodies'),
  triad('labor-achievement-decay', 'achievement', 'labor', 'decay', 'depends_on', 'opposes'),
  triad('gift-debt-release', 'debt', 'gift', 'release', 'depends_on', 'limits'),
  triad('teacher-student-successor', 'student', 'teacher', 'successor', 'depends_on', 'transmits'),
  triad('warning-repetition-obligation', 'warning', 'repetition', 'obligation', 'transmits', 'embodies'),
  triad('loss-mourning-continuance', 'loss', 'mourning', 'continuance', 'transmits', 'limits'),
  triad('question-evidence-revision', 'revision', 'evidence', 'question', 'depends_on', 'limits'),
];
export interface PersistentStress {
  readonly id: string;
  readonly poles: readonly [string, string];
  readonly pressure: number;
  readonly unresolvedDebt: number;
  /** Pointers to existing episodes, never generated history. */
  readonly eventIds: readonly string[];
}
export const STRESS_AXES = [
  ['truth', 'cohesion'], ['scarcity', 'generosity'], ['obligation', 'liberty'],
  ['grief', 'continuance'], ['known', 'unknown'],
] as const;
export interface LocalReferent { readonly id: string; readonly kind: 'person' | 'place' | 'building' | 'event' | 'practice' | 'concept' }
export interface LocalRelation extends ConceptRelation { readonly sourceId: string }
export interface SeedBinding {
  readonly id: string;
  readonly clusterId: string;
  readonly carrierId: string;
  readonly roles: Readonly<Record<string, string>>;
  readonly parentIds: readonly string[];
  readonly eventIds: readonly string[];
}
export function validateCluster(cluster: ConceptCluster): boolean {
  const ids = new Set(cluster.nodes.map(n => n.id));
  return ids.size === cluster.nodes.length && ids.size >= 2 && cluster.relations.length > 0 &&
    cluster.relations.every(r => ids.has(r.from) && ids.has(r.to) && r.from !== r.to) &&
    cluster.nodes.every(n => cluster.relations.some(r => r.from === n.id || r.to === n.id));
}
export function validBinding(cluster: ConceptCluster, binding: SeedBinding, referents: readonly LocalReferent[]): boolean {
  const ids = new Set(referents.map(r => r.id));
  return validateCluster(cluster) && binding.clusterId === cluster.id &&
    Object.keys(binding.roles).length === cluster.nodes.length &&
    cluster.nodes.every(n => ids.has(binding.roles[n.id] ?? '')) &&
    new Set(Object.values(binding.roles)).size === cluster.nodes.length;
}
/** Structural well-formedness alone is insufficient: the local binding must carry the edges. */
export function coherentBinding(cluster: ConceptCluster, binding: SeedBinding, referents: readonly LocalReferent[], relations: readonly LocalRelation[]): boolean {
  return validBinding(cluster, binding, referents) && cluster.relations.every(edge => relations.some(local =>
    local.from === binding.roles[edge.from] && local.to === binding.roles[edge.to] &&
    local.kind === edge.kind && local.sourceId.trim().length > 0));
}
/** Explicit caller-driven rebinding; no generations, witnesses or events are fabricated. */
export function rebindSeed(cluster: ConceptCluster, parent: SeedBinding, next: Pick<SeedBinding, 'id' | 'carrierId' | 'roles' | 'eventIds'>,
  referents: readonly LocalReferent[], relations: readonly LocalRelation[]): SeedBinding | undefined {
  if (parent.clusterId !== cluster.id || !next.id || next.id === parent.id) return undefined;
  const binding: SeedBinding = { ...next, roles: { ...next.roles }, eventIds: [...next.eventIds], clusterId: cluster.id, parentIds: [parent.id] };
  return coherentBinding(cluster, binding, referents, relations) ? binding : undefined;
}
export type TypologicalOperator = 'parallels' | 'inverts' | 'causes' | 'fulfills' | 'reinterprets' | 'descends_from' | 'contradicts' | 'absorbs';
export interface TypologicalLink {
  readonly fromBindingId: string;
  readonly toBindingId: string;
  readonly operator: TypologicalOperator;
  readonly carrierId: string;
  readonly eventIds: readonly string[];
}
/** Link existence is not proof of the carrier's interpretation. */
export function validTypologicalLink(link: TypologicalLink, bindings: readonly SeedBinding[]): boolean {
  const ids = new Set(bindings.map(b => b.id));
  return link.fromBindingId !== link.toBindingId && ids.has(link.fromBindingId) && ids.has(link.toBindingId);
}
export interface FitnessInputs {
  readonly supported: number;
  readonly defeated: number;
  readonly rhythm: number;
  readonly repetition: number;
  readonly salience: number;
  readonly candidateBindings: readonly SeedBinding[];
  readonly referents: readonly LocalReferent[];
  readonly localRelations: readonly LocalRelation[];
}
const unit = (n: number) => Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
export interface CulturalFitness {
  /** Null means untested, not false; repetition and prestige never count as warrant. */
  readonly inferentialFitness: number | null;
  readonly resonanceFitness: number;
  readonly generativityFitness: number;
  readonly coherentBindings: number;
}
export function culturalFitness(cluster: ConceptCluster, input: FitnessInputs): CulturalFitness {
  const support = Number.isFinite(input.supported) ? Math.max(0, input.supported) : 0;
  const defeat = Number.isFinite(input.defeated) ? Math.max(0, input.defeated) : 0;
  const coherent = new Set(input.candidateBindings.filter(b => coherentBinding(cluster, b, input.referents, input.localRelations))
    .map(b => JSON.stringify(cluster.nodes.map(n => [n.id, b.roles[n.id]])))).size;
  return {
    inferentialFitness: support + defeat === 0 ? null : support / (support + defeat),
    resonanceFitness: (unit(input.rhythm) + unit(input.repetition) + unit(input.salience)) / 3,
    generativityFitness: coherent / (coherent + 1), coherentBindings: coherent,
  };
}