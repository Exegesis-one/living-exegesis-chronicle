import { describe, expect, it } from 'vitest';
import { keldMarginEnvironment, runVerificationBenchmark } from '@/lib/verification-benchmark';
import { compressionDiscountedYield } from '@/lib/historicity';
import { folioEntries, inscribe } from '@/lib/stratigraphy-folio';

describe('logarithmic compression discount', () => {
  it('divides depth × recoverability by 1 + ln(1 + compression)', () => {
    expect(compressionDiscountedYield(4, 0.5, 0)).toBeCloseTo(2);
    expect(compressionDiscountedYield(4, 0.5, Math.E - 1)).toBeCloseTo(1);
  });
  it('penalises each extra layer less than the previous one', () => {
    const cost = (c: number) => compressionDiscountedYield(1, 1, c) - compressionDiscountedYield(1, 1, c + 5);
    expect(cost(0)).toBeGreaterThan(cost(50));
  });
});

describe('stratigraphy folio', () => {
  const run = runVerificationBenchmark('keld-margin', [400], keldMarginEnvironment);
  const entries = folioEntries(run.state);
  it('lists only surviving forms with normalised pressure support', () => {
    expect(entries.length).toBeGreaterThan(0);
    for (const e of entries) {
      expect(Math.max(...Object.values(e.evidence))).toBeGreaterThanOrEqual(0.08);
      if (e.pressures.length) expect(e.pressures.reduce((s, p) => s + p.support, 0)).toBeCloseTo(1);
    }
  });
  it('gives a reading support from evidence; an unlisted lineage earns no lineage support', () => {
    const e = entries.find(x => x.candidates.length && x.pressures.length)!;
    const best = inscribe(e, e.candidates[0]!.protocol, e.pressures[0]!.uncertainty);
    expect(best.support).toBeGreaterThan(0);
    const absent = (['somatic_witness', 'statistical_prediction', 'embodied_ordeal'] as const).find(p => !e.candidates.some(c => c.protocol === p));
    if (absent) expect(inscribe(e, absent, e.pressures[0]!.uncertainty).support).toBeLessThan(best.support);
  });
});
