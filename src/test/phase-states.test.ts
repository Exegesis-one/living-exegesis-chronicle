import { describe, expect, it } from 'vitest';
import { phasePopulationOf } from '@/lib/phase-states';
import { phasePressureOf } from '@/lib/phase-pressure';
import { relief, type SapienceVector } from '@/lib/civilization-affordance';

describe('frozen historical phase contracts', () => {
  it('partitions WorldPhasePressure exactly into passive and primed pressure', () => {
    const result = phasePressureOf([
      phasePopulationOf({ id: 'passive', state: 'latent', surplus: 0.035 }),
      phasePopulationOf({ id: 'primed', state: 'primed', surplus: 0.038, primingEvidenceIds: ['gain:1'] }),
    ]);
    expect(result.passivePressure).toBeCloseTo(Math.exp(-0.5), 14);
    expect(result.primedPressure).toBeCloseTo(Math.exp(-0.2), 14);
    expect(result.worldPhasePressure).toBe(result.passivePressure + result.primedPressure);
    expect(result.primedRatio).toBeCloseTo(Math.exp(-0.2) / (Math.exp(-0.5) + Math.exp(-0.2)), 14);
  });
  it('keeps the activation boundary exactly 0.04 without adding a priming band', () => {
    expect(phasePopulationOf({ id: 'a', state: 'active', surplus: 0.04 }).phase).toBe('active');
    expect(() => phasePopulationOf({ id: 'a', state: 'active', surplus: 0.039 })).toThrow();
    expect(() => phasePopulationOf({ id: 'l', state: 'latent', surplus: 0.04 })).toThrow();
    expect(phasePopulationOf({ id: 'p', state: 'primed', surplus: -0.05, primingEvidenceIds: ['gain:1'] }).phase).toBe('latent');
  });
  it('requires actual priming evidence rather than just a state label', () => {
    expect(() => phasePopulationOf({ id: 'p', state: 'primed', surplus: 0.035, primingEvidenceIds: [] })).toThrow();
    expect(() => phasePressureOf([{ id: 'p', phase: 'latent', surplus: 0.035, primingEvidenceIds: [''] }])).toThrow();
  });
  it('requires both former activation and surviving residue for ghosts', () => {
    expect(() => phasePopulationOf({ id: 'g', state: 'ghost', surplus: 0.035, activationEvidenceIds: [], residueEvidenceIds: ['remnant:1'] })).toThrow();
    expect(() => phasePopulationOf({ id: 'g', state: 'ghost', surplus: 0.035, activationEvidenceIds: ['birth:1'], residueEvidenceIds: [] })).toThrow();
    const ghost = { id: 'g', state: 'ghost' as const, surplus: 0.035, activationEvidenceIds: ['birth:1'], residueEvidenceIds: ['remnant:1'] };
    expect(phasePressureOf([phasePopulationOf(ghost)]).primedPressure).toBe(0);
    expect(phasePressureOf([phasePopulationOf({ ...ghost, primingEvidenceIds: ['gain:1'] })]).primedPressure).toBeCloseTo(Math.exp(-0.5), 14);
  });
  it('never turns surplus alone into sub-sapient uplift', () => {
    expect(phasePressureOf([phasePopulationOf({ id: 's', state: 'sub-sapient', surplus: 0.25 })]).worldPhasePressure).toBe(0);
  });
  it('preserves the directional contact relief equation', () => {
    const a: SapienceVector = [0.2, 0.8, 0.4, 0.6, 0.035];
    const b: SapienceVector = [0.7, 0.3, 0.4, 0.9, 0.045];
    expect(relief(a, b)).toBeCloseTo(0.5 * 0.8 + 0.3 * 0.4 + 0.01 * 0.965, 14);
    expect(relief(b, a)).toBeCloseTo(0.5 * 0.7, 14);
    expect(relief(a, a)).toBe(0);
  });
});