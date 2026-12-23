import { describe, expect, it } from 'vitest';
import { compareBatch, compareReference, type MolecularReference } from '../lib/c1-molecular-reference-lab';
const example: MolecularReference = { id: 'fixture-1', sourceUrl: 'https://<scrubbed-url-domain>/fixture', sourceRecord: 'synthetic test only', species: 'fixture molecule', property: 'dipole-moment', value: 2, unit: 'debye', conditions: 'fixture', uncertainty: 0.2, status: 'calculated' };
describe('R0.2 reference comparison', () => {
  it('reports signed residual and uncertainty-relative difference', () => {
    expect(compareReference(example, { referenceId: 'fixture-1', value: 2.1, unit: 'debye' }).withinUncertainty).toBe(true);
  });
  it('rejects wrong units', () => {
    expect(() => compareReference(example, { referenceId: 'fixture-1', value: 2, unit: 'angstrom' })).toThrow();
  });
  it('reports absent predictions without fabricating values', () => {
    expect(compareBatch([example], []).missing).toEqual(['fixture-1']);
  });
  it('does not invent uncertainty', () => {
    expect(compareReference({ ...example, uncertainty: undefined }, { referenceId: 'fixture-1', value: 3, unit: 'debye' }).withinUncertainty).toBeNull();
  });
});
