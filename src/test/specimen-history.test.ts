import { describe, it, expect } from 'vitest';
import type { EcologicalNode } from '@/lib/descent-types';
import type { NativeCivilization } from '@/lib/native-civilization';
import { specimenAncestorIds, specimenForest, specimenNames, specimenAccounts, specimenRecords } from '@/lib/specimen-history';

const node = (id: string, generation: number, parents: string[] = []): EcologicalNode => ({ id, generation, parents, niche: 'harvester', parts: [], population: 1, fitness: 1, traits: { harvest: .5, ingestion: .1, mobility: .1, branching: .5, cohesion: .5, sensing: .1, memory: .1, manipulation: .1, flexibility: .5, size: .5 } });
describe('natural history evidence projection', () => {
  it('keeps extinct ancestry and both parents of a cross', () => {
    const a = { ...node('a', 0), extinctAt: 1 }, b = node('b', 1, ['a']), c = node('c', 2, ['a', 'b']);
    expect([...specimenAncestorIds([a, b, c], new Set(['c']))].sort()).toEqual(['a', 'b', 'c']);
    expect(specimenForest([c, b, a]).rows.map(r => [r.node.id, r.depth])).toEqual([['a', 0], ['b', 1], ['c', 1]]);
    expect(c.parents).toEqual(['a', 'b']);
  });
  it('does not create ancestry from a missing parent or cyclic link', () => {
    const nodes = [node('a', 0, ['b']), node('b', 1, ['a']), node('c', 1, ['missing'])];
    expect(specimenForest(nodes).rows.map(r => r.node.id)).toEqual(['a', 'b', 'c']);
  });
  it('leaves unnamed organisms unnamed and only admits exact-referent testimony', () => {
    const w = { descent: { radiation: { nodes: [node('a', 0)], records: [] }, lexicon: [], records: [] }, people: [{ id: 'p', known: {}, stories: [{ id: 'right', referent: 'a', episodeId: 'e' }, { id: 'other', referent: 'b', episodeId: 'e' }] }], episodes: [], records: [] } as unknown as NativeCivilization;
    expect(specimenNames(w).get('a')).toBe('Unnamed lineage');
    expect(specimenAccounts(w, 'a').map(a => a.story.id)).toEqual(['right']);
    expect(specimenRecords(w, 'a')).toEqual([]);
  });
});