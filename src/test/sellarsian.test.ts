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
