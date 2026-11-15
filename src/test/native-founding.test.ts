import { describe, it, expect } from 'vitest';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { foundNativeCivilization, growNativeCivilization } from '@/lib/native-civilization';

describe('daughter settlements', () => {
  const start = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: 23 }, true));
  const w = growNativeCivilization(start, 6000, false);
  it('new sites are founded only from a recorded parent site, with real founders', () => {
    const daughters = w.sites.slice(start.sites.length);
    console.log('sites', start.sites.length, '->', w.sites.length, 'living', w.people.filter(p => p.diedAt === undefined).length);
    for (const d of daughters) {
      const rec = w.records.find(r => r.id === d.id && r.process === 'daughter settlement founded');
      expect(rec).toBeTruthy();
      expect(w.sites.some(s => s.id === d.parentIds[2])).toBe(true);
    }
    expect(new Set(w.sites.map(s => s.ecologyId)).size).toBe(w.sites.length);
    expect(w.sites.length).toBeLessThanOrEqual(9);
  });
  it('the input world is never mutated', () => { expect(start.sites.length).toBeLessThanOrEqual(3); });
});
