import { describe, expect, it } from 'vitest';
import { bodyBubbles, bodyParts, countOf } from '@/lib/body-parts';
import type { EcologicalNode, OrganismTraits } from '@/lib/descent-types';

const T = (o: Partial<OrganismTraits> = {}): OrganismTraits => ({ harvest: 0, ingestion: 0, mobility: 0, branching: 0, cohesion: 0, sensing: 0, memory: 0, manipulation: 0, flexibility: 0.3, size: 0.4, ...o });
const node = (id: string, parents: string[], generation: number, traits: OrganismTraits, niche: EcologicalNode['niche'] = 'ingestor'): EcologicalNode => ({ id, parents, generation, niche, traits, fitness: 1, population: 10, parts: ['envelope'] } as any);
const a = node('a', ['cell'], 1, T({ mobility: 0.34, sensing: 0.34, ingestion: 0.5 })), b = node('b', ['a'], 5, T({ mobility: 0.5, sensing: 0.34, manipulation: 0.34, ingestion: 0.5 })), c = node('c', ['b'], 9, T({ mobility: 0.84, sensing: 0.67, manipulation: 0.67, memory: 0.4, ingestion: 0.5 }));
const byId = new Map([a, b, c].map(n => [n.id, n]));

describe('body parts in the evolutionary chain', () => {
  it('every part has an origin: the oldest ancestor in the unbroken line that already had it', () => {
    const parts = bodyParts(c, byId), by = (k: string, i: number) => parts.find(p => p.kind === k && p.index === i)!;
    expect(by('limb', 0).origin).toBe('a'); expect(by('limb', 2).origin).toBe('b'); expect(by('limb', 4).origin).toBe('c');
    expect(by('arm', 0).origin).toBe('b'); expect(by('arm', 1).origin).toBe('c'); expect(by('head', 0).origin).toBe('a');
    expect(by('limb', 0).ancestral).toBe(true); expect(by('limb', 4).inherited).toBe(false);
    expect(parts.every(p => byId.has(p.origin) && byId.get(p.origin)!.generation <= c.generation)).toBe(true);
  });
  it('the ledger has as many parts as the traits give, and every bubble belongs to a part in it', () => {
    const parts = bodyParts(c, byId), ids = new Set(parts.map(p => p.id));
    expect(parts.filter(p => p.kind === 'limb').length).toBe(countOf(c, 'limb')); expect(parts.filter(p => p.kind === 'eye').length).toBe(2);
    for (const up of [false, true]) { const bubbles = bodyBubbles(c, parts, up); expect(bubbles.length).toBeGreaterThan(parts.length); expect(bubbles.every(x => ids.has(x.part))).toBe(true); expect(new Set(bubbles.map(x => x.part)).size).toBe(parts.filter(p => bubbles.some(x => x.part === p.id)).length); }
  });
  it('a part lost in a descendant is not drawn, and every niche draws bubbles from its ledger', () => {
    const lost = node('d', ['c'], 12, T({ mobility: 0.17, sensing: 0.67, ingestion: 0.5 })); const m = new Map([...byId, ['d', lost]]);
    expect(bodyParts(lost, m).filter(p => p.kind === 'limb').length).toBe(1);
    for (const niche of ['harvester', 'recycler', 'microbe'] as const) { const n = node(`n:${niche}`, [], 1, T({ branching: 0.5, harvest: 0.5, size: 0.5 }), niche), ps = bodyParts(n, new Map()); expect(ps.length).toBeGreaterThan(0); expect(bodyBubbles(n, ps).length).toBeGreaterThan(0); }
  });
  it('is deterministic', () => { expect(JSON.stringify(bodyBubbles(c, bodyParts(c, byId)))).toBe(JSON.stringify(bodyBubbles(c, bodyParts(c, byId)))); });
});
