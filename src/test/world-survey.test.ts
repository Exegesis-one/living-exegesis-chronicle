import { describe, expect, it } from 'vitest';
import { batchChecks, gini, surveyConditions } from '@/lib/caf/world-survey';
import { recurringFaults } from '@/lib/caf/trial-log';

describe('world survey', { timeout: 300000 }, () => {
  it('measures gini exactly', () => {
    expect(gini([1, 1, 1, 1])).toBe(0);
    expect(gini([0, 0, 0, 4])).toBeCloseTo(0.75);
  });
  it('round 1: residents born during growth reason, so seed 23 forms a rival school and enters early', () => {
    const r = surveyConditions(23, 'slow');
    expect(r.checks.C5?.passed).toBe(true);
    expect(Number(r.metrics['ticksToReadiness'])).toBeLessThan(7040);
  });
  it('flags flat resource skew across a batch and counts survey faults as recurring', () => {
    const reports = [777, 11].map(s => surveyConditions(s, 'fast'));
    expect(reports.every(r => r.faults.includes('C2_NO_GROUND_PROPERTIES'))).toBe(true);
    expect(batchChecks(reports).C3_batch.passed).toBe(false);
    expect(recurringFaults().find(f => f.fault === 'ground has no hardness, porosity or saturation')?.worlds).toBe(6);
  });
});
