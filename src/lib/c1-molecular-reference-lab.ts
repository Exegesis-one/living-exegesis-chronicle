// R0.2: evidence-gated reference measurements, NOT a reactive chemistry engine.
// This lab never infers chemical bonds or replication from proximity.
export interface MolecularReference {
  id: string;
  sourceUrl: string;
  sourceRecord: string;
  species: string;
  property: 'bond-length' | 'dipole-moment' | 'association-free-energy';
  value: number;
  unit: 'angstrom' | 'debye' | 'kJ/mol';
  conditions: string;
  uncertainty?: number;
  status: 'experimental' | 'calculated';
}
export interface MolecularPrediction {
  referenceId: string;
  value: number;
  unit: MolecularReference['unit'];
}
export interface ReferenceComparison {
  referenceId: string;
  residual: number;
  normalizedResidual: number | null;
  withinUncertainty: boolean | null;
}
export function validateReference(r: MolecularReference): void {
  if (!r.id.trim() || !r.sourceUrl.startsWith('https://') || !r.sourceRecord.trim() || !r.species.trim() || !r.conditions.trim()) throw new Error('Missing reference provenance');
  const units = { 'bond-length': 'angstrom', 'dipole-moment': 'debye', 'association-free-energy': 'kJ/mol' } as const;
  if (units[r.property] !== r.unit || !Number.isFinite(r.value) || (r.uncertainty !== undefined && (!Number.isFinite(r.uncertainty) || r.uncertainty <= 0))) throw new Error('Invalid reference measurement');
}
export function compareReference(reference: MolecularReference, prediction: MolecularPrediction): ReferenceComparison {
  validateReference(reference);
  if (prediction.referenceId !== reference.id || prediction.unit !== reference.unit || !Number.isFinite(prediction.value)) throw new Error('Incomparable prediction');
  const residual = prediction.value - reference.value;
  const normalizedResidual = reference.uncertainty === undefined ? null : residual / reference.uncertainty;
  return { referenceId: reference.id, residual, normalizedResidual,
    withinUncertainty: normalizedResidual === null ? null : Math.abs(normalizedResidual) <= 1 };
}
export function compareBatch(references: MolecularReference[], predictions: MolecularPrediction[]) {
  const byId = new Map<string, MolecularReference>();
  for (const r of references) { validateReference(r); if (byId.has(r.id)) throw new Error('Duplicate reference'); byId.set(r.id, r); }
  const seen = new Set<string>();
  const comparisons = predictions.map(p => { if (seen.has(p.referenceId)) throw new Error('Duplicate prediction'); seen.add(p.referenceId); const r = byId.get(p.referenceId); if (!r) throw new Error('Unknown reference'); return compareReference(r, p); });
  return { comparisons, missing: references.filter(r => !seen.has(r.id)).map(r => r.id) };
}
