import { describe, expect, it } from 'vitest';
import { adaptBiology, prepareC1, type ObservedCapability } from '../lib/c1-biological-adapter';
import { c1Audit, c1Run } from '../lib/c1-resource-lab';

const observed = (value: number, observationId: string): ObservedCapability => ({
  value, source: { worldSeed: 7, lineageId: 'L1', observationId, mechanism: 'measured lower-level behavior' },
});
const evidence = () => ({ position: 0, energy: observed(4, 'energy-1'), movementPerTick: observed(1, 'move-1'),
  sensingRadius: observed(4, 'sense-1'), storageCapacity: observed(8, 'store-1') });

describe('C1 biological provenance gate', () => {
  it('refuses to invent movement and sensing when absent', () => {
    const result = adaptBiology({ position: 0, energy: observed(4, 'energy-1') });
    expect(result.status).toBe('blocked');
    if (result.status === 'blocked') expect(result.faults).toContain('missing-observed-speed');
  });
  it('refuses mixing observations from different lineages', () => {
    const input = evidence();
    input.sensingRadius.source.lineageId = 'L2';
    const result = adaptBiology(input);
    expect(result.status).toBe('blocked');
    if (result.status === 'blocked') expect(result.faults).toContain('mixed-lineage-evidence');
  });
  it('retains provenance and runs only with complete supplied observations', () => {
    const prepared = prepareC1(evidence(), [{ id: 'food', x: 2, food: 3 }]);
    expect(prepared.status).toBe('ready');
    if (prepared.status !== 'ready') return;
    expect(prepared.provenance.speed.observationId).toBe('move-1');
    const result = c1Run(prepared.state, 4);
    expect(c1Audit(prepared.state, result).energyError).toBeLessThan(1e-9);
  });
});
