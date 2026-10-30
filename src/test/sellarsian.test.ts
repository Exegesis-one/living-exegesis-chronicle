import { describe, it, expect } from 'vitest';
import { worldModelOf, weave } from '@/lib/sellarsian';
import { seedGrid, runGrid } from '@/lib/atomic-grid';
import type { AmnesiacState } from '@/lib/amnesiac';

const cit = { text: '', cite: 'x', note: '' };
const ch = (id: string, communityId?: string, extra: any = {}) => ({ id, entries: [{ field: 'Name', value: id, citation: cit }, { field: 'Occupation', value: 'miller', citation: cit }], ...(communityId ? { communityId } : {}), ...extra });
const s = {
  characters: [ch('hero'), ch('resident-1', 'a'), ch('resident-2', 'a')],
  world: { ticks: 10, infill: [], communities: [{ id: 'a', name: 'Aham', siteId: 'a', residents: [], customs: [], visits: 0 }], buildings: [],
    events: [{ id: 'pressure-deceit-resident-1-1', kind: 'crime', text: 'shaved the weights', witnesses: ['resident-2'], tick: 1, year: 1, motifs: [], citation: cit }] },
} as unknown as AmnesiacState;

describe('sellarsian world-models', () => {
  it('posits a hostile motive in another only from a witnessed public deed', () => {
    const m = worldModelOf(s, s.characters[2]!);
    const p = m.posits.find(x => x.aboutId === 'resident-1')!;
    expect(p.deedIds).toEqual(['pressure-deceit-resident-1-1']);
    expect(p.claim).toMatch(/moved by/);
    expect(worldModelOf(s, s.characters[1]!).posits.some(x => x.kind === 'other')).toBe(false);
  });
  it('weaving a posit is idempotent and lowers creed confidence', () => {
    const id = 'posit:resident-2:resident-1';
    const w = weave(weave(s, 'hero', id), 'hero', id);
    expect(w.characters[0]!.woven).toEqual([id]);
    const before = worldModelOf(s, s.characters[0]!).posits.find(p => p.id === 'posit:hero:creed')!.confidence;
    const after = worldModelOf(w, w.characters[0]!).posits.find(p => p.id === 'posit:hero:creed')!.confidence;
    expect(after).toBeLessThan(before);
  });
  it('the gear grid is deterministic', () => {
    expect(runGrid(seedGrid(s), 15)).toEqual(runGrid(seedGrid(s), 15));
  });
});

import { situate, PROVISIONAL } from '@/lib/sellarsian';
describe('epistemic intake sieve', () => {
  const deed = (text: string) => ({ id: text, text, witnessed: true, tick: 1 });
  it('admits an unprepared observation only provisionally, at 35%', () => {
    const r = situate(undefined, deed('shaved the weights'));
    expect(r.prior).toEqual({ hostile: true, confidence: PROVISIONAL, intake: 'provisional' });
    expect(r.strain).toBe(0);
  });
  it('a deed against a held belief lowers confidence by 0.2 and adds 0.25 strain', () => {
    const r = situate({ hostile: false, confidence: 0.7, intake: 'coherent' }, deed('shaved the weights'));
    expect(r.clash).toBe(true);
    expect(r.prior.confidence).toBe(0.5);
    expect(r.prior.hostile).toBe(false);
    expect(r.strain).toBe(0.25);
  });
  it('a fitting deed reinforces a held belief by 0.15', () => {
    expect(situate({ hostile: true, confidence: 0.5, intake: 'coherent' }, deed('stole grain')).prior.confidence).toBe(0.65);
  });
  it('a worn-thin belief flips to the new provisional theory, marked contested', () => {
    expect(situate({ hostile: false, confidence: 0.35, intake: 'coherent' }, deed('struck a child')).prior).toEqual({ hostile: true, confidence: PROVISIONAL, intake: 'contested' });
  });
  it('a resident who trusted the culprit records strain and a fault line', () => {
    const st = { ...s, characters: s.characters.map(c => c.id === 'resident-2' ? { ...c, bonds: { 'resident-1': 3 } } : c) } as AmnesiacState;
    const m = worldModelOf(st, st.characters[2]!);
    expect(m.drag).toBe(0.25);
    expect(m.faults.some(f => f.b === 'pressure-deceit-resident-1-1')).toBe(true);
    expect(worldModelOf(s, s.characters[2]!).drag).toBe(0);
  });
});
