import { describe, expect, it } from 'vitest';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { foundNativeCivilization, growUntilReady, nativeConcepts, nativeOntology, nativeReadiness } from '@/lib/native-civilization';
import { bootstrapOntologyGraph, ontologyFaults, resolveRigidityConflict, scaffoldCalibration } from '@/lib/teleology-relaxer';
import { deriveGlossProfile, glossForm, glossText, glossToken } from '@/lib/native-gloss';
import type { CulturalNode } from '@/lib/ontology-types';

describe('executed teleological ontology', { timeout: 240000 }, () => {
  const w = growUntilReady(foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: 777 }, true)), 24000);
  const graph = nativeOntology(w);
  it('executes a complete four-anchor chain for every living participant with no orphan edges', () => {
    expect(nativeReadiness(w).ready).toBe(true);
    expect(ontologyFaults(graph)).toEqual([]);
    for (const p of w.people) expect(graph.edges.some(e => e.personId === p.id)).toBe(true);
    for (const e of graph.edges) {
      expect(graph.nodes[e.embodiedRoot]?.rigidity).toBeGreaterThanOrEqual(80);
      expect(graph.nodes[e.calibration]?.rigidity).toBe(60);
      expect(graph.nodes[e.adultVerification]?.values['success']).toBe(true);
      expect(graph.nodes[e.folkEtiology]?.status).toBe('conjecture');
    }
    console.log('MEASURED ONTOLOGY', JSON.stringify({ seed: w.descent.seed, ticks: w.ticks, archetype: graph.archetype, nodes: Object.keys(graph.nodes).length, chains: graph.edges.length, divergences: graph.divergences.length, pending: graph.pending.length }));
  });
  it('keeps established IAS and inherited body untouched for all five target goals', () => {
    const before = JSON.stringify(w.descent);
    for (const target of ['steward-debt-payer', 'pattern-completer', 'archive-echo', 'symbiont-weaver', 'crucible-refiner'] as const) {
      const result = scaffoldCalibration(w.descent, target);
      expect(result.revisedPav).toEqual(w.descent.pav); expect(result.revisedBody).toEqual(w.descent.body);
      for (const weight of Object.values(result.soft)) expect(weight).toBeGreaterThanOrEqual(0.5);
      for (const weight of Object.values(result.soft)) expect(weight).toBeLessThanOrEqual(0.6);
    }
    expect(JSON.stringify(w.descent)).toBe(before);
  });
  it('resolves only unexecuted proposals downward through 100, 80, 60 and 30', () => {
    const node: CulturalNode = { id: 'test', rigidity: 100, domain: 'physical', label: 'constraint', parentIds: [], sourceIds: [], features: [], sourceTick: 0, status: 'observed', values: { viable: true } };
    for (const tier of [80, 60, 30] as const) {
      const candidate = { ...node, id: `proposal:${tier}`, rigidity: tier, status: 'proposal' as const, values: { viable: false } };
      expect(resolveRigidityConflict(node, candidate, 'viable', true).node.values['viable']).toBe(true);
      expect(candidate.values.viable).toBe(false);
      expect(resolveRigidityConflict(node, { ...candidate, status: 'received' }, 'viable', true).decision.accepted).toBe(false);
    }
    expect(resolveRigidityConflict(node, { ...node, status: 'proposal' }, 'viable', false).decision.accepted).toBe(false);
  });
  it('fallback uses existing planetary material and never manufactures a niche or childhood', () => {
    const result = bootstrapOntologyGraph(w.descent, new Map());
    expect(Object.values(result.graph.nodes).filter(n => n.domain === 'physical')).toHaveLength(6);
    expect(result.graph.nodes[result.graph.decisions[0]?.nodeId ?? '']?.rigidity).toBe(100);
    expect(graph.edges.every(e => e.calibrationStage === 'recorded-learning')).toBe(true);
  });
  it('records lost-reason divergence only through actual retained-parent and telling receipts', () => {
    expect(graph.divergences.length).toBeGreaterThan(0);
    const stories = new Map(w.people.flatMap(p => p.stories).map(s => [s.id, s]));
    for (const d of graph.divergences) {
      expect(d.kind).toBe('reason-not-transmitted');
      const parent = stories.get(d.sourceIds[0] ?? ''), child = stories.get(d.sourceIds[1] ?? '');
      expect(parent?.explanationHeld).toBe(true); expect(child?.explanationHeld).toBe(false);
      expect(child?.parentIds).toContain(parent?.id);
      expect(d.conflictingMemories.every(m => w.people.some(p => p.id === m.personId))).toBe(true);
    }
  });
  it('roundtrips the graph as plain saved data and reproduces it deterministically', () => {
    expect(JSON.parse(JSON.stringify(graph))).toEqual(graph);
    const { ontology: _ontology, ...withoutGraph } = w;
    expect(nativeOntology(withoutGraph)).toEqual(graph);
  });
  it('romanizes real carrying units with inspectable grounding and stable lexical parent roots', () => {
    const profile = deriveGlossProfile(w.descent);
    expect(new Set(Object.values(profile.units)).size).toBe(Object.keys(profile.units).length);
    expect(glossText('ǁ ǃ ǀ ʘ', profile)).not.toMatch(/[ǁǃǀʘ]/);
    expect(glossForm(['ba', 'ma'])).toBe('Bama');
    const node = graph.nodes[w.people[0]?.id ?? '']; if (!node) throw new Error('Missing measured participant');
    const token = glossToken(w.descent, node, graph, profile);
    expect(token.nodeId).toBe(node.id); expect(token.rawChannelForm).toBe(w.people[0]?.name);
    expect(token.surfaceForm).not.toMatch(/[ǁǃǀʘ@]/);
    expect(glossToken(w.descent, node, graph, profile)).toEqual(token);
    expect(nativeConcepts(w).size).toBeGreaterThanOrEqual(200);
  });
  it('uses distinct concrete dense and thin click glosses without adding channels', () => {
    const thin = deriveGlossProfile({ ...w.descent, pav: { ...w.descent.pav, fluidDensity: 'thin-gaseous', fluidMedium: 'vapor-sparse' }, body: w.descent.body ? { ...w.descent.body, channels: ['click'] } : undefined } as typeof w.descent);
    const dense = deriveGlossProfile({ ...w.descent, pav: { ...w.descent.pav, fluidDensity: 'dense-supercritical' }, body: w.descent.body ? { ...w.descent.body, channels: ['click'] } : undefined } as typeof w.descent);
    expect(thin.units['ǃ']).toBe("k'e"); expect(dense.units['ǃ']).toBe('go');
    expect(thin.envelope).toBe('CVC-CV'); expect(dense.envelope).toBe('CV-CVC');
  });
});