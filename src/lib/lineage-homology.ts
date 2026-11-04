import { bounded, protocolOf, VERIFICATION_PROTOCOLS, type EvidenceVector, type VerificationProtocol } from './verification';
/** Observable traits only: deliberately no object names, lineage IDs or private causal pointers. */
export interface HomologyObservation {
  geometry: readonly string[]; operations: readonly string[]; evidence: EvidenceVector;
}
export interface HomologyCandidate { protocol: VerificationProtocol; support: number; channels: readonly string[] }
/** Shared structure suggests a pathway, not proof of historical descent; convergence remains possible. */
export function compareVerificationHomology(observation: HomologyObservation): HomologyCandidate[] {
  return VERIFICATION_PROTOCOLS.map(protocol => {
    const geometry = protocol.geometry.length ? protocol.geometry.filter(g => observation.geometry.includes(g)).length / protocol.geometry.length : 0;
    const operations = protocol.operations.filter(o => observation.operations.includes(o)).length / protocol.operations.length;
    const channels: string[] = [];
    const material = Math.max(observation.evidence.material, observation.evidence.spatial);
    if (geometry > 0 && material > 0) channels.push('geometry');
    if (operations > 0 && observation.evidence.procedural > 0) channels.push('procedure');
    const support = bounded(geometry * material * 0.4 + operations * observation.evidence.procedural * 0.6);
    return { protocol: protocol.id, support, channels };
  }).filter(c => c.support > 0).sort((a, b) => b.support - a.support || a.protocol.localeCompare(b.protocol));
}
export function observableProtocol(protocol: VerificationProtocol, evidence: EvidenceVector): HomologyObservation {
  const definition = protocolOf(protocol);
  return { geometry: Math.max(evidence.material, evidence.spatial) >= 0.08 ? [...definition.geometry] : [],
    operations: evidence.procedural >= 0.08 ? [...definition.operations] : [], evidence: { ...evidence } };
}