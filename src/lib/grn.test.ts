import { describe, it, expect } from 'vitest';
import { equilibrium, regulationW, cognitiveRuntime, planetInputs, LOCI, type PlanetInputs } from './grn';
const flat: PlanetInputs = { energyDriver: 0.5, solvent: 0.5, mineralChemistry: 0.5, hydrologicalVolatility: 0.5, tectonicStress: 0.5, circadianStability: 0.5 };
describe('GRN', () => {
  it('settles every locus inside (0,1)', () => {
    const x = equilibrium(flat, regulationW(7));
    for (const l of LOCI) { expect(x[l]).toBeGreaterThan(0); expect(x[l]).toBeLessThan(1); }
  });
  it('heavier mineralization lowers plasticity', () => {
    const lo = equilibrium({ ...flat, mineralChemistry: 0.1 }, regulationW(7));
    const hi = equilibrium({ ...flat, mineralChemistry: 0.95 }, regulationW(7));
    expect(hi.sensorimotorPlasticity).toBeLessThan(lo.sensorimotorPlasticity);
  });
  it('rollout budget stays within 4..32', () => {
    const r = cognitiveRuntime(equilibrium({ ...flat, energyDriver: 1, hydrologicalVolatility: 1 }, regulationW(3)));
    expect(r.rollouts).toBeGreaterThanOrEqual(4); expect(r.rollouts).toBeLessThanOrEqual(32);
  });
  it('is deterministic per world seed', () => {
    const pav = { energyFlux: 'steady-thermal', fluidMedium: 'aqueous-rapid', mineralPrecipitation: 'silica-heavy' };
    expect(planetInputs(42, pav)).toEqual(planetInputs(42, pav));
  });
});
