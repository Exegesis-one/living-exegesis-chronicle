import { describe, expect, it } from 'vitest';
import { particleEnergy, runParticles, stepParticles, type ParticleWorld } from '../lib/c1-particle-lab';

describe('R0 physical interaction baseline', () => {
  it('is reproducible for identical seeds', () => {
    expect(runParticles(17, 100)).toEqual(runParticles(17, 100));
  });
  it('conserves pairwise momentum in an isolated two-particle system', () => {
    const w: ParticleWorld = { size: 20, particles: [
      { id: 0, x: 9, y: 10, vx: 0, vy: 0, mass: 1, charge: 1 },
      { id: 1, x: 11, y: 10, vx: 0, vy: 0, mass: 1, charge: -1 },
    ] };
    const next = stepParticles(w);
    expect(next.particles[0]!.vx + next.particles[1]!.vx).toBeCloseTo(0, 12);
    expect(next.particles[0]!.vx).toBeGreaterThan(0);
    expect(next.particles[1]!.vx).toBeLessThan(0);
    expect(Number.isFinite(particleEnergy(next).total)).toBe(true);
  });
  it('records numerical energy drift rather than assuming conservation', () => {
    const result = runParticles(2, 200);
    expect(Number.isFinite(result.energyDrift)).toBe(true);
    expect(result.steps).toBe(200);
  });
});
