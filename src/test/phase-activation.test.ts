import { describe, expect, it } from 'vitest';
import { BASINS, type SapienceVector } from '@/lib/civilization-affordance';
import { runPreservationAudit, type AuditPopulation } from '@/lib/phase-activation-audit';

const vector = (v: SapienceVector, surplus: number): SapienceVector => [v[0], v[1], v[2], v[3], surplus];
const source: AuditPopulation = { id: 'keeper', vector: vector(BASINS['memory-keeper'], 0.25), phase: 'active' };
const hermit: AuditPopulation = { id: 'hermit', vector: vector(BASINS['deepcraft-hermit'], 0.035), phase: 'latent' };
const contact = { sourceId: 'keeper', targetId: 'hermit' };

describe('preservation activation audit', () => {
  it('runs Tony’s 0.25 / 0.035 -> 0.045 scenario with activation in generation two', () => {
    const result = runPreservationAudit([source, hermit], [contact]);
    expect(result.timeline[0]?.populations[0]?.vector[4]).toBe(0.25);
    expect(result.timeline[1]?.populations[1]?.phase).toBe('latent');
    expect(result.timeline[2]?.populations[1]?.vector[4]).toBeCloseTo(0.045, 14);
    expect(result.births[0]).toMatchObject({ generation: 2, origin: 'activation', populationId: 'hermit' });
    expect(result.timeline[10]?.populations[1]?.phase).toBe('active');
  });
  it('changes only surplus, never teaches or uplifts the four faculties', () => {
    const result = runPreservationAudit([source, hermit], [contact]);
    for (const row of result.timeline) expect(row.populations[1]?.vector.slice(0, 4)).toEqual(hermit.vector.slice(0, 4));
    expect(hermit.vector[4]).toBe(0.035);
  });
  it('does not activate without actual audit contact', () => {
    const result = runPreservationAudit([source, hermit], []);
    expect(result.births).toHaveLength(0);
    expect(result.timeline[10]?.populations[1]?.vector[4]).toBe(0.035);
  });
  it('deep deficits stay latent after the same 0.01 savings', () => {
    const result = runPreservationAudit([source, { ...hermit, vector: vector(hermit.vector, -0.05) }], [contact]);
    expect(result.births).toHaveLength(0);
    expect(result.timeline[10]?.populations[1]?.phase).toBe('latent');
  });
  it('separates revival from activation using explicit prior activity', () => {
    const result = runPreservationAudit([source, { ...hermit, formerlyActive: true }], [contact]);
    expect(result.births[0]?.origin).toBe('revival');
  });
  it('requires later generations for secondary activation and removes activated pressure contributions', () => {
    const second = { ...hermit, id: 'second' };
    const result = runPreservationAudit([source, hermit, second], [contact, { sourceId: 'hermit', targetId: 'second' }]);
    expect(result.births.map(b => b.generation)).toEqual([2, 4]);
    expect(result.timeline[2]?.pressure.latentCount).toBe(1);
    expect(result.timeline[4]?.pressure.worldPhasePressure).toBe(0);
  });
  it('does not turn surplus-rich sub-sapient biomass into a civilization', () => {
    const result = runPreservationAudit([source, { ...hermit, phase: 'sub-sapient' }], [contact]);
    expect(result.births).toHaveLength(0);
  });
});