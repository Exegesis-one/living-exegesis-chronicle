/** Comparative Stratigraphy Folio: a read-only projection over the verification laboratory.
 * Shows surviving forms, their evidence channels and blind homology support. Never reveals the
 * recorded protocol as an answer and never invents keeper reactions; inscriptions and deployments
 * are the Scholar's own notes, kept outside the laboratory history. */
import { bounded, protocolOf, pressureMagnitude, type ClaimKind, type HistoricalForm, type Uncertainty, type VerificationProtocol, type VerificationState } from './verification';
import { compareVerificationHomology, observableProtocol, type HomologyCandidate } from './lineage-homology';
import { isSurviving } from './historicity';

export interface FolioEntry {
  formId: string; claimKind: ClaimKind; bornYear: number;
  livingExplanation: readonly string[]; explanationStrength: number;
  evidence: HistoricalForm['evidence'];
  /** Observable traits only. */
  geometry: readonly string[]; operations: readonly string[];
  candidates: readonly HomologyCandidate[];
  /** Pressures implied by candidate lineages, weighted by blind support (sums to 1 when any exist). */
  pressures: readonly { uncertainty: Uncertainty; support: number }[];
  /** Current recorded need on this claim: latest pressure × value; 0 when no observation exists. */
  need: number;
  active: boolean;
}

export function folioEntries(state: VerificationState): FolioEntry[] {
  const active = new Set(Object.values(state.active));
  const latest = new Map<string, number>();
  for (const o of state.observations) if (o.year === state.year) latest.set(o.claimId, Math.max(latest.get(o.claimId) ?? 0, pressureMagnitude(o) * o.value));
  return state.forms.filter(isSurviving).map(f => {
    const seen = observableProtocol(f.protocol, f.evidence);
    const candidates = compareVerificationHomology(seen);
    const weights = new Map<Uncertainty, number>();
    for (const c of candidates) for (const u of protocolOf(c.protocol).solves) weights.set(u, (weights.get(u) ?? 0) + c.support);
    const total = [...weights.values()].reduce((a, b) => a + b, 0);
    const pressures = [...weights].map(([uncertainty, w]) => ({ uncertainty, support: total ? w / total : 0 }))
      .sort((a, b) => b.support - a.support || a.uncertainty.localeCompare(b.uncertainty));
    return { formId: f.id, claimKind: f.currentFunction, bornYear: f.bornYear, livingExplanation: f.currentExplanation,
      explanationStrength: f.explanationStrength, evidence: f.evidence, geometry: seen.geometry, operations: seen.operations,
      candidates, pressures, need: bounded(latest.get(f.claimId) ?? 0), active: active.has(f.id) };
  }).sort((a, b) => a.bornYear - b.bornYear || a.formId.localeCompare(b.formId));
}

export interface FolioInscription { formId: string; lineage: VerificationProtocol; pressure: Uncertainty; support: number }
/** Support is how well the surviving evidence backs the chosen reading — not a verdict on truth. */
export function inscribe(entry: FolioEntry, lineage: VerificationProtocol, pressure: Uncertainty): FolioInscription {
  const lineageSupport = entry.candidates.find(c => c.protocol === lineage)?.support ?? 0;
  const top = entry.candidates[0]?.support ?? 0;
  const pressureSupport = entry.pressures.find(p => p.uncertainty === pressure)?.support ?? 0;
  const fits = protocolOf(lineage).solves.includes(pressure) ? 1 : 0.5;
  return { formId: entry.formId, lineage, pressure, support: bounded((top ? lineageSupport / top : 0) * 0.6 * fits + pressureSupport * 0.4) };
}

export type DeploymentMove = 'confront' | 'council' | 'syncretize' | 'silent';
export const DEPLOYMENT_MOVES: readonly { move: DeploymentMove; label: string; detail: string }[] = [
  { move: 'confront', label: 'Put it to the keeper', detail: 'Privately present the reading to whoever keeps the living practice.' },
  { move: 'council', label: 'Enter it at council', detail: 'Offer the reading as a public counter-warrant.' },
  { move: 'syncretize', label: 'Propose both', detail: 'Keep the living practice and add the recovered use beside it.' },
  { move: 'silent', label: 'Keep it in the notebook', detail: 'Leave the living world undisturbed.' },
];
