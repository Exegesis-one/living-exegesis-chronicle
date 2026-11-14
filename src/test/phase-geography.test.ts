import { describe, expect, it } from 'vitest';
import { clarkEvansR, phaseGeographyOf, type LocatedPopulation } from '@/lib/phase-geography';

const P = (id: string, x: number, phase: LocatedPopulation['phase'], surplus: number): LocatedPopulation => ({ id, x, y: 0, phase, surplus });

describe('spatial PhasePressure telemetry', () => {
  it('counts only latents within one hop as accessible', () => {
    const g = phaseGeographyOf([P('a', 0, 'active', 0.1), P('near', 5, 'latent', 0.035), P('far', 100, 'latent', 0.035)], [], { hop: 10, area: 1000 });
    expect(g.latentWithinOneHop).toBe(1);
    expect(g.potential.activationAccessibility).toBeCloseTo(0.5, 12);
  });
  it('cascade reach follows a latent chain but stops at a gap', () => {
    const g = phaseGeographyOf([P('a', 0, 'active', 0.1), P('l1', 8, 'latent', 0.035), P('l2', 16, 'latent', 0.035), P('l3', 60, 'latent', 0.035)], [], { hop: 10, area: 1000 });
    expect(g.potential.cascadePotential).toBeCloseTo(2 / 3, 12);
    expect(g.potential.activationAccessibility).toBeCloseTo(1 / 3, 12);
  });
  it('a world with no active population has zero accessibility, whatever its pressure', () => {
    const g = phaseGeographyOf([P('l1', 0, 'latent', 0.039), P('l2', 1, 'latent', 0.039)], [], { hop: 10, area: 100 });
    expect(g.potential.phasePressure).toBeGreaterThan(1.5);
    expect(g.potential.activationAccessibility).toBe(0);
    expect(g.potential.cascadePotential).toBe(0);
  });
  it('Clark-Evans R is below 1 for a tight clump and null for fewer than two points', () => {
    const clump = Array.from({ length: 10 }, (_, i) => ({ x: i * 0.1, y: 0 }));
    expect(clarkEvansR(clump, 10000)!).toBeLessThan(1);
    expect(clarkEvansR([{ x: 0, y: 0 }], 100)).toBeNull();
  });
  it('rejects a nonpositive hop', () => {
    expect(() => phaseGeographyOf([], [], { hop: 0, area: 1 })).toThrow(RangeError);
  });
});
