import { describe, it, expect } from 'vitest';
import { routingGini, betweenness, consultationMetrics, mortalityDisplacement } from '@/lib/consultation-metrics';
import type { NativeCivilization, NativePerson, NativeReceipt } from '@/lib/native-civilization';
const person = (id: string): NativePerson => ({ id, name: id, nameParents: [], siteId: 'site', ancestorId: 'root', originEpisodeId: 'origin', known: {}, stories: [], games: [] });
const contact = (tick: number, actor: string, listener: string): NativeReceipt => ({ id: `contact:${tick}`, tick, actor, listener, referent: 'tool', gameId: 'g', parentIds: [], form: [], received: [], success: true, outcome: 1, effort: 1, response: 'coordinate', siteId: 'site' });
describe('routing telemetry', () => {
  it('measures uniform and concentrated traffic including zero-contact residents', () => {
    expect(routingGini([2, 2, 2])).toBe(0); expect(routingGini([0, 0, 6])).toBeCloseTo(2 / 3); expect(routingGini([0, 0])).toBe(0);
  });
  it('measures directed bridge centrality without treating repeats as shorter paths', () => {
    expect(betweenness(['a', 'b', 'c'], [{ actor: 'a', listener: 'b' }, { actor: 'b', listener: 'c' }])).toEqual({ a: 0, b: 0.5, c: 0 });
  });
  it('counts the actual directed receipt distribution and recorded copied models', () => {
    const w = { ticks: 1000, people: [person('a'), { ...person('b'), copied: ['a'] }, person('c')], episodes: [contact(1, 'a', 'b'), contact(2, 'c', 'b')] } as unknown as NativeCivilization;
    const m = consultationMetrics(w);
    expect(m.contacts).toBe(2); expect(m.inDegreeDistribution[0]?.inDegree).toBe(2);
    expect(m.inDegreeDistribution[0]?.traffic).toBe(2); expect(m.apprenticeshipDensity).toBeCloseTo(1 / 6);
  });
  it('requires a full real death window and uses surviving callers rather than invented successors', () => {
    const w = { ticks: 1200, people: [{ ...person('a'), diedAt: 600 }, person('b'), { ...person('c'), parentIds: ['a'] }], episodes: [contact(500, 'b', 'a'), contact(700, 'b', 'c')] } as unknown as NativeCivilization;
    expect(mortalityDisplacement(w)[0]).toMatchObject({ eligible: true, retentionRatio: 1, anchors: { lineage: 1, apprentice: 0, site: 0, other: 0 } });
    expect(mortalityDisplacement({ ...w, ticks: 800 })[0]?.retentionRatio).toBeNull();
  });
});