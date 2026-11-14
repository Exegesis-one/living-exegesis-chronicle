import { describe, it, expect } from 'vitest';
import { sapienceVectorOf, signatureOf, evaluateContact, nativeRetention, surplusObligation, importProsthetic, searchSuccessor, basinOf, BASINS, prostheticClass } from '@/lib/civilization-affordance';
import type { PlanetaryAffordanceVector as PAV } from '@/lib/planetary-affordance';

const pav = { energyFlux: 'high-periodic', fluidMedium: 'aqueous-rapid', mineralPrecipitation: 'silica-heavy', fluidDensity: 'shallow-marine', inheritanceChannel: 'molecular-nucleic', dissipationRate: 'glass-static' } as unknown as PAV;
const path = ['growth:iterative', 'organization:bilateral', 'support:strut', 'transport:branching-distribution', 'sensing:cephalized', 'manipulation:precision-grasp'];

describe('civilization affordance', () => {
  it('keeps a five-dimension vector, never a scalar', () => { expect(sapienceVectorOf(path, pav)).toHaveLength(5); });
  it('is deterministic', () => { expect(signatureOf(path, pav)).toEqual(signatureOf(path, pav)); });
  it('names two apexes and two bottlenecks, disjoint', () => {
    const s = signatureOf(path, pav); expect(s.apexes.some(a => s.bottlenecks.includes(a))).toBe(false);
    expect(s.prosthetics.every(p => p.builtFrom === s.apexes[0])).toBe(true);
  });
  it('deep abyss caps surplus', () => { expect(sapienceVectorOf(path, { ...pav, fluidDensity: 'deep-abyssal' } as PAV)[4]).toBeLessThanOrEqual(0.08); });
  it('classifies centroids as themselves', () => { for (const [k, v] of Object.entries(BASINS)) expect(basinOf(v)).toBe(k); });
  it('trade is relief: mirror basins barely relieve each other', () => {
    expect(evaluateContact(BASINS['oceanic-resonator'], BASINS['oceanic-resonator']).regime).toBe('mirror-indifference');
    expect(evaluateContact(BASINS['memory-keeper'], BASINS['deepcraft-hermit']).complementarity).toBeGreaterThan(0.9);
  });
  it('atrophy hierarchy: craft < models < habits < topology', () => {
    const r = (['manipulation', 'prediction', 'communication', 'sociality'] as const).map(d => nativeRetention(d, 25));
    expect(r[0]).toBeLessThan(r[1]!); expect(r[1]).toBeLessThan(r[2]!); expect(r[2]).toBeLessThan(r[3]!);
    expect(nativeRetention('manipulation', 4)).toBeCloseTo(0.505, 2);
  });
  it('surplus ratchets to its ceiling instead of decaying', () => { expect(surplusObligation(50)).toBeCloseTo(1.75); expect(surplusObligation(500)).toBe(2.5); });
  it('replacement vs overlay prosthetics', () => { expect(prostheticClass('manipulation')).toBe('replacement'); expect(prostheticClass('sociality')).toBe('overlay'); });
  it('prosthetic phases and successor search route to surviving apex', () => {
    const p = importProsthetic(BASINS['memory-keeper'], BASINS['deepcraft-hermit'], 'manipulation', 60);
    expect(p.phase).toBe('assimilated-orthodoxy'); expect(p.nativeAtrophy).toBeGreaterThan(0.9);
    expect(searchSuccessor(p)[0]!.medium).toBe('communication');
  });
});
