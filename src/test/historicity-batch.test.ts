import { expect, it } from 'vitest';
import { runVerificationBenchmark } from '@/lib/verification-benchmark';
import type { HistoricityProfile } from '@/lib/historicity';
it('runs 100 fixed synthetic worlds through 500, 1000 and 2000 active years without prescribing regime outcomes', () => {
  const totals: Record<string, number> = {}, rows: (HistoricityProfile & { seed: string })[] = [];
  for (let i = 0; i < 100; i++) {
    const run = runVerificationBenchmark(`historicity-v1:${i}`, [500, 1000, 2000]);
    expect(run.profiles.map(p => p.year)).toEqual([500, 1000, 2000]);
    const ids = new Set(run.state.forms.map(f => f.id));
    expect(run.state.forms.every(f => f.parentIds.every(id => ids.has(id)))).toBe(true);
    for (const p of run.profiles) {
      expect(Object.values(p).filter(v => typeof v === 'number').every(Number.isFinite)).toBe(true);
      expect(p.scholarRecoverability).toBeGreaterThanOrEqual(0);
      expect(p.scholarRecoverability).toBeLessThanOrEqual(1);
      expect(p.historicalYield).toBeCloseTo(p.traceDepth * p.scholarRecoverability / (1 + Math.log(1 + p.historicalCompression)));
      totals[`${p.year}:${p.regime}`] = (totals[`${p.year}:${p.regime}`] ?? 0) + 1;
      rows.push({ seed: run.seed, ...p });
    }
  }
  console.info('HISTORICITY_BATCH', JSON.stringify({ worlds: 100, epochs: [500, 1000, 2000], totals,
    meanYield: [500, 1000, 2000].map(year => ({ year, value: rows.filter(r => r.year === year).reduce((s, r) => s + r.historicalYield, 0) / 100 })) }));
}, 600000);