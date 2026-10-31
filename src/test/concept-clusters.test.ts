import { describe, expect, it } from 'vitest';
import { CONCEPT_CLUSTERS, STRESS_AXES, coherentBinding, culturalFitness, rebindSeed, validateCluster, validBinding, validTypologicalLink,
  type LocalReferent, type LocalRelation, type SeedBinding } from '@/lib/concept-clusters';

const cluster = CONCEPT_CLUSTERS.find(c => c.id === 'striver-force');
if (!cluster) throw new Error('Missing pursuit cluster');
const referents: LocalReferent[] = [
  { id: 'surveyor', kind: 'person' }, { id: 'dune', kind: 'place' },
  { id: 'ferryman', kind: 'person' }, { id: 'flood', kind: 'event' },
];
const relations: LocalRelation[] = [
  { from: 'surveyor', to: 'dune', kind: 'opposes', sourceId: 'survey-work' },
  { from: 'ferryman', to: 'flood', kind: 'opposes', sourceId: 'flood-record' },
];
const seed: SeedBinding = { id: 'dune-tale', clusterId: cluster.id, carrierId: 'surveyor', roles: { a: 'surveyor', b: 'dune' }, parentIds: [], eventIds: ['survey-work'] };
const next: SeedBinding = { ...seed, id: 'river-tale', carrierId: 'ferryman', roles: { a: 'ferryman', b: 'flood' }, parentIds: [seed.id], eventIds: ['flood-record'] };
const inputs = { supported: 0, defeated: 0, rhythm: 1, repetition: 1, salience: 1, candidateBindings: [seed, next], referents, localRelations: relations };

describe('relational substrate', () => {
  it('provides ten connected dyads and ten connected triads with stable unique IDs', () => {
    expect(CONCEPT_CLUSTERS.filter(c => c.nodes.length === 2)).toHaveLength(10);
    expect(CONCEPT_CLUSTERS.filter(c => c.nodes.length === 3)).toHaveLength(10);
    expect(new Set(CONCEPT_CLUSTERS.map(c => c.id)).size).toBe(20);
    expect(CONCEPT_CLUSTERS.every(validateCluster)).toBe(true);
  });
  it('includes truth/cohesion and grief/continuance stresses', () => {
    expect(STRESS_AXES).toContainEqual(['truth', 'cohesion']);
    expect(STRESS_AXES).toContainEqual(['grief', 'continuance']);
  });
  it('rejects missing nodes, collapsed roles and invented referents', () => {
    expect(validBinding(cluster, { ...seed, roles: { a: 'surveyor' } }, referents)).toBe(false);
    expect(validBinding(cluster, { ...seed, roles: { a: 'surveyor', b: 'surveyor' } }, referents)).toBe(false);
    expect(validBinding(cluster, { ...seed, roles: { a: 'Ahab', b: 'whale' } }, referents)).toBe(false);
  });
  it('requires supported local relations, not random assignment to existing nouns', () => {
    expect(coherentBinding(cluster, seed, referents, relations)).toBe(true);
    expect(coherentBinding(cluster, { ...seed, roles: { a: 'surveyor', b: 'flood' } }, referents, relations)).toBe(false);
    expect(coherentBinding(cluster, seed, referents, [{ ...relations[0], from: 'surveyor', to: 'dune', kind: 'opposes', sourceId: '' }])).toBe(false);
  });
  it('rebinds a surveyor/dune geometry to ferryman/flood without changing its edges or the parent', () => {
    const before = JSON.stringify({ seed, cluster });
    const rebound = rebindSeed(cluster, seed, next, referents, relations);
    expect(rebound).toEqual(next);
    expect(JSON.stringify({ seed, cluster })).toBe(before);
    expect(rebindSeed(cluster, seed, { ...next, roles: { a: 'surveyor', b: 'flood' } }, referents, relations)).toBeUndefined();
  });
  it('keeps high resonance independent of untested or defeated warrant', () => {
    expect(culturalFitness(cluster, inputs).inferentialFitness).toBeNull();
    const defeated = culturalFitness(cluster, { ...inputs, defeated: 2 });
    expect(defeated.inferentialFitness).toBe(0);
    expect(defeated.resonanceFitness).toBe(1);
  });
  it('counts only distinct coherent future bindings, not copies or unbounded ambiguity', () => {
    expect(culturalFitness(cluster, inputs).coherentBindings).toBe(2);
    expect(culturalFitness(cluster, inputs).generativityFitness).toBeCloseTo(2 / 3);
    expect(culturalFitness(cluster, { ...inputs, candidateBindings: [seed, { ...seed, id: 'copy' }] }).coherentBindings).toBe(1);
    expect(culturalFitness(cluster, { ...inputs, localRelations: [] }).generativityFitness).toBe(0);
  });
  it('retains cross-story operators without treating a link as proof', () => {
    const link = { fromBindingId: seed.id, toBindingId: next.id, operator: 'reinterprets' as const, carrierId: 'ferryman', eventIds: ['flood-record'] };
    expect(validTypologicalLink(link, [seed, next])).toBe(true);
    expect(validTypologicalLink({ ...link, toBindingId: 'missing' }, [seed, next])).toBe(false);
    expect(validTypologicalLink({ ...link, toBindingId: seed.id }, [seed, next])).toBe(false);
  });
  it('is deterministic and clamps malformed numeric fitness inputs', () => {
    expect(culturalFitness(cluster, inputs)).toEqual(culturalFitness(cluster, inputs));
    expect(culturalFitness(cluster, { ...inputs, rhythm: Infinity, repetition: -2, salience: 4 }).resonanceFitness).toBeCloseTo(1 / 3);
  });
});