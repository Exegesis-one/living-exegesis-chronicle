import { describe, expect, it } from 'vitest';
import { batchChecks, gini, schoolSiteIds, substrateSpread, surveyConditions } from '@/lib/caf/world-survey';
import { substrateOf, type TerrainCell } from '@/lib/world-canvas';
import { recurringFaults } from '@/lib/caf/trial-log';

describe('world survey', { timeout: 300000 }, () => {
  it('measures gini exactly', () => {
    expect(gini([1, 1, 1, 1])).toBe(0);
    expect(gini([0, 0, 0, 4])).toBeCloseTo(0.75);
  });
  it('counts every camp holder and never counts an unknown home as a second site', () => {
    const school = { referent: 'tool', camps: [{ cause: 'organism:a', holders: ['a', 'b'] }, { cause: 'material:t', holders: ['c', 'missing'] }] };
    expect(schoolSiteIds(school, new Map([['a', 'home'], ['b', 'away'], ['c', 'home']]))).toEqual(['home', 'away']);
    expect(schoolSiteIds(school, new Map([['a', 'home'], ['b', 'home'], ['c', 'home']]))).toEqual(['home']);
  });
  it('round 1: residents born during growth reason, so seed 23 forms a rival school and enters early', () => {
    const r = surveyConditions(23, 'slow');
    expect(r.checks.C5?.passed).toBe(true);
    expect(Number(r.metrics['ticksToReadiness'])).toBeLessThan(7040);
  });
  it('derives ground from relief, crust and water alone: peaks harden, rifts fracture, sea saturates', () => {
    const cell = (elev: number, extra: Partial<TerrainCell> = {}): TerrainCell => ({ id: 0, x: 0, y: 0, r: 1, elev, down: -1, acc: 1, sink: false, moist: 0.5, near: [], ...extra });
    const low = substrateOf(cell(0), 0, 1), peak = substrateOf(cell(1), 0, 1);
    expect(peak.hardness).toBeCloseTo(0.7); expect(low.hardness).toBeCloseTo(0.15);
    expect(peak.porosity).toBeLessThan(low.porosity);
    expect(substrateOf(cell(0.3, { rock: 'rift' }), 0, 1).hardness).toBeLessThan(substrateOf(cell(0.3), 0, 1).hardness);
    expect(substrateOf(cell(0, { sea: true }), 0, 1).saturation).toBe(1);
    expect(substrateSpread([low, peak]).hardness).toBeCloseTo(0.55);
  });
  it('flags flat resource skew across a batch and counts survey faults as recurring', () => {
    const reports = [777, 11].map(s => surveyConditions(s, 'fast'));
    expect(reports.every(r => r.checks.C2?.passed && Number(r.metrics['groundSpread']) >= 0.25)).toBe(true);
    expect(batchChecks(reports).C3_batch.passed).toBe(false);
    expect(recurringFaults().find(f => f.fault === 'ground has no hardness, porosity or saturation')?.worlds).toBe(6);
  });
});
