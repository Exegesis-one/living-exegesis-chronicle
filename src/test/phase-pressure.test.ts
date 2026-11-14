import { describe, expect, it } from 'vitest';
import { activationPotential, phasePressureOf, type PhasePopulation } from '@/lib/phase-pressure';

const latent = (id: string, surplus: number): PhasePopulation => ({ id, surplus, phase: 'latent' });

describe('world PhasePressure', () => {
  it('uses Tony’s 0.04 boundary and exponential deficit formula', () => {
    expect(activationPotential(latent('hermit', 0.035), 100)).toBeCloseTo(Math.exp(-100 * 0.005), 14);
    expect(phasePressureOf([latent('hermit', 0.035)]).boundary).toBe(0.04);
  });
  it('distinguishes 100 populations at deficit 0.09 from 100 at deficit 0.002', () => {
    const deep = Array.from({ length: 100 }, (_, i) => latent(`deep:${i}`, -0.05));
    const near = Array.from({ length: 100 }, (_, i) => latent(`near:${i}`, 0.038));
    expect(phasePressureOf(deep).worldPhasePressure).toBeCloseTo(100 * Math.exp(-9), 12);
    expect(phasePressureOf(near).worldPhasePressure).toBeCloseTo(100 * Math.exp(-0.2), 12);
    expect(phasePressureOf(near).worldPhasePressure).toBeGreaterThan(phasePressureOf(deep).worldPhasePressure * 1000);
  });
  it('sums only latent populations, never active or sub-sapient ones', () => {
    const result = phasePressureOf([latent('latent', 0.035), { id: 'active', phase: 'active', surplus: 0.25 }, { id: 'biomass', phase: 'sub-sapient', surplus: 0.038 }]);
    expect(result.latentCount).toBe(1);
    expect(result.worldPhasePressure).toBeCloseTo(Math.exp(-0.5), 14);
  });
  it('reports a finite zero for an empty world', () => {
    expect(phasePressureOf([]).worldPhasePressure).toBe(0);
    expect(phasePressureOf([]).meanActivationPotential).toBe(0);
  });
  it('keeps count and mean separate from extensive pressure', () => {
    const one = phasePressureOf([latent('a', 0.035)]);
    const two = phasePressureOf([latent('a', 0.035), latent('b', 0.035)]);
    expect(two.worldPhasePressure).toBeCloseTo(one.worldPhasePressure * 2, 14);
    expect(two.meanActivationPotential).toBe(one.meanActivationPotential);
  });
  it('does not silently retain an active-boundary population as latent', () => {
    expect(() => activationPotential(latent('boundary', 0.04))).toThrow(RangeError);
    expect(activationPotential({ id: 'boundary', phase: 'active', surplus: 0.04 })).toBe(0);
  });
  it('rejects duplicate identities rather than counting the same population twice', () => {
    expect(() => phasePressureOf([latent('same', 0.035), latent('same', 0.03)])).toThrow();
  });
  it('rejects invalid calibration and nonfinite surplus', () => {
    for (const k of [0, -1, Infinity, NaN]) expect(() => phasePressureOf([], k)).toThrow(RangeError);
    expect(() => activationPotential(latent('bad', NaN))).toThrow(RangeError);
  });
  it('is deterministic and does not mutate its world input', () => {
    const rows = Object.freeze([Object.freeze(latent('a', 0.035))]);
    expect(phasePressureOf(rows)).toEqual(phasePressureOf(rows));
    expect(rows[0]?.surplus).toBe(0.035);
  });
});