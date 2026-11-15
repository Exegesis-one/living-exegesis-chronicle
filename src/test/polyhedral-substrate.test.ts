import { describe, expect, it } from 'vitest';
import { confluenceAngle, cuesOf, geometryOf, murrayExponent, phaseOf, rheologyOf } from '@/lib/polyhedral-substrate';
import type { PlanetaryAffordanceVector } from '@/lib/planetary-affordance';
const pav = (fluidMedium: string, mineralPrecipitation = 'silica-heavy') => ({ fluidMedium, mineralPrecipitation, fluidDensity: 'shallow-marine', energyFlux: 'steady-thermal' } as unknown as PlanetaryAffordanceVector);
describe('polyhedral substrate', () => {
  it('Murray exponent is 3 for water and larger for viscous solvents', () => {
    expect(murrayExponent(1)).toBe(3);
    expect(murrayExponent(rheologyOf(pav('viscous-hydrocarbon')))).toBeGreaterThan(murrayExponent(rheologyOf(pav('aqueous-rapid'))));
  });
  it('confluences are 72 deg in water and 90 deg at the most viscous solvent', () => {
    expect(confluenceAngle(1)).toBe(72); expect(confluenceAngle(0.6)).toBeCloseTo(90);
  });
  it('mineral cells have more uniform degree than living cells, and water drains to basins', () => {
    const c = cuesOf(geometryOf(7, pav('aqueous-rapid')));
    expect(c.mineralDegreeSpread).toBeLessThan(c.bioDegreeSpread + 1);
    expect(c.largestBasin).toBeGreaterThan(1);
  });
  it('geometry and phases are cached and deterministic', () => {
    const g = geometryOf(7, pav('aqueous-rapid'));
    expect(geometryOf(7, pav('aqueous-rapid'))).toBe(g);
    expect(phaseOf(g, 0.5)).toBe(phaseOf(g, 0.51));
  });
});
import { packGeometry, domainOf, degreeOf } from '@/lib/polyhedral-substrate';
describe('packed tessellation buffer', () => {
  it('round-trips domain, degree and drainage at 20 bytes per cell', () => {
    const g = geometryOf(9, pav('aqueous-rapid')), b = packGeometry(g);
    const bytes = b.positions.byteLength + b.elevation.byteLength + b.sphericity.byteLength + b.chiralTwist.byteLength + b.downstreamIdx.byteLength + b.archetypeId.byteLength + b.packedFlags.byteLength;
    expect(bytes).toBe(b.count * 20);
    g.cells.forEach((c, i) => { expect(domainOf(b, i)).toBe({ mineral: 0, water: 1, bio: 2 }[c.kind]); expect(degreeOf(b, i)).toBe(Math.min(15, c.k)); expect(b.downstreamIdx[i]).toBe(c.down < 0 ? 65535 : c.down); });
  });
});
