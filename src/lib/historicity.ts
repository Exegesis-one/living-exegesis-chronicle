/** Recomputable programmer diagnostics. Never supplies omniscient knowledge to residents/Scholar. */
import { bounded, protocolOf, PROTOCOL_IDS, type HistoricalForm, type VerificationState } from './verification';
import { compareVerificationHomology, observableProtocol } from './lineage-homology';
export type HistoricityRegime = 'static_equilibrium' | 'fertile_palimpsest' | 'opaque_ruin' | 'mixed';
export const HISTORICITY_CALIBRATION = { version: 1, minimumDepth: 2, recoverability: 0.35, fossilShare: 0.2 } as const;
export interface HistoricityProfile {
  year: number; forms: number; survivingForms: number; traceDepth: number; maximumTraceDepth: number;
  genealogicalDensity: number; lineageProductivity: number; interpretiveDistance: number;
  historicalCompression: number; verificationComplexity: number; protocolDiversity: number;
  verificationEntropy: number; protocolDepth: number; scholarRecoverability: number;
  historicalYield: number; survivalRate: number; extinctionRate: number; captureRate: number;
  fossilizationRate: number; regime: HistoricityRegime;
}
/** Logarithmic: each extra stratum costs less than the one before, so deep ruins stay worth investigating. */
export const compressionDiscountedYield = (depth: number, recoverability: number, compression: number) => depth * recoverability / (1 + Math.log(1 + Math.max(0, compression)));
const average = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / Math.max(1, values.length);
export const isSurviving = (form: HistoricalForm) => Math.max(...Object.values(form.evidence)) >= 0.08;
export function lineageDepths(state: VerificationState): Map<string, number> {
  const byId = new Map(state.forms.map(f => [f.id, f]));
  if (byId.size !== state.forms.length) throw new Error('Duplicate historical form');
  const depths = new Map<string, number>(), visiting = new Set<string>();
  const visit = (id: string): number => {
    const cached = depths.get(id); if (cached !== undefined) return cached;
    const form = byId.get(id); if (!form) throw new Error(`Missing historical parent: ${id}`);
    if (visiting.has(id)) throw new Error('Cyclic historical lineage');
    visiting.add(id);
    let depth = 1;
    for (const parentId of form.parentIds) {
      const parent = byId.get(parentId);
      if (!parent || parent.bornYear >= form.bornYear) throw new Error('Historical parents must predate descendants');
      // Copies and ornamentation add no functional depth.
      const transition = parent.protocol !== form.protocol || parent.currentFunction !== form.currentFunction ? 1 : 0;
      depth = Math.max(depth, visit(parentId) + transition);
    }
    visiting.delete(id); depths.set(id, depth); return depth;
  };
  for (const f of state.forms) visit(f.id);
  return depths;
}
export function deriveHistoricity(state: VerificationState): HistoricityProfile {
  const depths = lineageDepths(state), byId = new Map(state.forms.map(f => [f.id, f]));
  const surviving = state.forms.filter(isSurviving), active = new Set(Object.values(state.active));
  const fossils = surviving.filter(f => !active.has(f.id) && f.explanationStrength < 0.12);
  const counts = PROTOCOL_IDS.map(id => surviving.filter(f => f.protocol === id).length), total = surviving.length;
  const diversity = counts.filter(n => n > 0).length;
  const entropy = -counts.reduce((sum, n) => { const p = n / Math.max(1, total); return p ? sum + p * Math.log2(p) : sum; }, 0) / Math.log2(PROTOCOL_IDS.length);
  let transitions = 0;
  const productive = new Set<string>();
  for (const f of state.forms) for (const id of f.parentIds) {
    const parent = byId.get(id);
    if (parent && (parent.protocol !== f.protocol || parent.currentFunction !== f.currentFunction)) {
      transitions++;
      productive.add(`${id}\0${f.protocol}\0${f.currentFunction}`);
    }
  }
  const recoverabilities = surviving.map(f => {
    const matches = compareVerificationHomology(observableProtocol(f.protocol, f.evidence));
    const actual = matches.find(c => c.protocol === f.protocol);
    const rival = matches.find(c => c.protocol !== f.protocol);
    // Blind discriminability, not the existence of a hidden parent pointer.
    return actual ? bounded(actual.support - (rival?.support ?? 0) * 0.5) : 0;
  });
  const recoverability = average(recoverabilities), traceDepth = average(surviving.map(f => depths.get(f.id) ?? 0));
  const interpretiveDistance = average(surviving.map(f => {
    const original = protocolOf(f.protocol).solves;
    const overlap = f.currentExplanation.filter(term => original.includes(term as typeof original[number])).length / Math.max(1, original.length);
    return bounded(1 - overlap * f.explanationStrength);
  }));
  const capture = new Set(state.episodes.filter(e => e.kind === 'capture').map(e => e.formId));
  const fossilizationRate = fossils.length / Math.max(1, total);
  const compression = average(surviving.map(f => (depths.get(f.id) ?? 1) / Math.max(0.1, f.evidence.material + f.evidence.spatial + f.evidence.procedural + f.evidence.linguistic)));
  const c = HISTORICITY_CALIBRATION;
  let regime: HistoricityRegime = 'mixed';
  if (traceDepth < c.minimumDepth && fossilizationRate < c.fossilShare) regime = 'static_equilibrium';
  else if (traceDepth >= c.minimumDepth && recoverability < c.recoverability) regime = 'opaque_ruin';
  else if (traceDepth >= c.minimumDepth && recoverability >= c.recoverability && fossilizationRate >= c.fossilShare) regime = 'fertile_palimpsest';
  return { year: state.year, forms: state.forms.length, survivingForms: total, traceDepth,
    maximumTraceDepth: Math.max(0, ...depths.values()), genealogicalDensity: state.forms.reduce((n, f) => n + f.parentIds.length, 0) / Math.max(1, state.forms.length),
    lineageProductivity: productive.size / Math.max(1, transitions), interpretiveDistance,
    historicalCompression: compression,
    verificationComplexity: average(surviving.map(f => protocolOf(f.protocol).operations.length + protocolOf(f.protocol).requires.length)),
    protocolDiversity: diversity, verificationEntropy: bounded(entropy), protocolDepth: Math.max(0, ...surviving.map(f => depths.get(f.id) ?? 0)),
    scholarRecoverability: recoverability, historicalYield: compressionDiscountedYield(traceDepth, recoverability, compression),
    survivalRate: total / Math.max(1, state.forms.length), extinctionRate: (state.forms.length - total) / Math.max(1, state.forms.length),
    captureRate: capture.size / Math.max(1, state.forms.length), fossilizationRate, regime };
}