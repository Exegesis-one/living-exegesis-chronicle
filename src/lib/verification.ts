/** Opt-in historical laboratory. Accumulates executed episodes; never writes the game ledger. */
export const PROTOCOL_IDS = ['somatic_witness', 'matched_token', 'intact_enclosure', 'accredited_mark', 'embodied_ordeal', 'spatial_triangulation', 'audit_network', 'statistical_prediction'] as const;
export type VerificationProtocol = typeof PROTOCOL_IDS[number];
export type Capability = 'witness' | 'mark' | 'replicate' | 'count' | 'match' | 'record' | 'enclose' | 'accredit' | 'measure' | 'network' | 'forecast';
export type Uncertainty = 'identity' | 'quantity' | 'tampering' | 'collusion' | 'access' | 'sampling';
export type ClaimKind = 'debt' | 'ownership' | 'labour' | 'marriage' | 'tribute' | 'boundary' | 'title' | 'precedent';
export type PersistenceClass = 'material' | 'spatial' | 'procedural' | 'linguistic';
export type EvidenceVector = Record<PersistenceClass, number>;
export interface ProtocolDefinition {
  id: VerificationProtocol; requires: readonly Capability[]; solves: readonly Uncertainty[];
  vulnerabilities: readonly Uncertainty[]; operations: readonly string[];
  geometry: readonly string[]; persistence: readonly PersistenceClass[];
  cost: number; capacity: number;
}
/** Alternatives, not a universal technology ladder. A successor must close the encountered crack. */
export const VERIFICATION_PROTOCOLS: readonly ProtocolDefinition[] = [
  { id: 'somatic_witness', requires: ['witness'], solves: ['identity'], vulnerabilities: ['collusion', 'quantity'], operations: ['presence', 'attest'], geometry: [], persistence: ['procedural', 'linguistic'], cost: 0.02, capacity: 12 },
  { id: 'matched_token', requires: ['mark', 'replicate', 'count', 'match', 'record'], solves: ['identity', 'quantity'], vulnerabilities: ['collusion', 'access'], operations: ['divide', 'mark', 'retain', 'reunite', 'match'], geometry: ['complementary-fracture'], persistence: ['material', 'procedural'], cost: 0.12, capacity: 80 },
  { id: 'intact_enclosure', requires: ['mark', 'record', 'enclose'], solves: ['tampering', 'quantity'], vulnerabilities: ['identity', 'access'], operations: ['enclose', 'seal', 'break', 'inspect'], geometry: ['closed-shell'], persistence: ['material', 'procedural'], cost: 0.15, capacity: 120 },
  { id: 'accredited_mark', requires: ['mark', 'record', 'accredit'], solves: ['identity', 'access'], vulnerabilities: ['collusion', 'tampering'], operations: ['authorize', 'impress', 'compare'], geometry: ['repeated-impression'], persistence: ['material', 'linguistic'], cost: 0.18, capacity: 250 },
  { id: 'embodied_ordeal', requires: ['witness', 'accredit'], solves: ['identity', 'collusion'], vulnerabilities: ['sampling', 'access'], operations: ['assemble', 'perform', 'attest'], geometry: [], persistence: ['procedural', 'linguistic'], cost: 0.25, capacity: 30 },
  { id: 'spatial_triangulation', requires: ['mark', 'measure', 'record'], solves: ['quantity', 'tampering'], vulnerabilities: ['identity', 'collusion'], operations: ['anchor', 'measure', 'intersect', 'compare'], geometry: ['three-fixed-anchors'], persistence: ['spatial', 'material', 'procedural'], cost: 0.28, capacity: 400 },
  { id: 'audit_network', requires: ['record', 'count', 'network', 'accredit'], solves: ['collusion', 'tampering', 'access'], vulnerabilities: ['sampling', 'identity'], operations: ['copy', 'cross-check', 'reconcile'], geometry: ['distributed-copies'], persistence: ['procedural', 'linguistic', 'material'], cost: 0.4, capacity: 1000 },
  { id: 'statistical_prediction', requires: ['record', 'count', 'network', 'forecast'], solves: ['sampling', 'quantity'], vulnerabilities: ['collusion', 'tampering'], operations: ['sample', 'aggregate', 'predict', 'compare'], geometry: [], persistence: ['procedural', 'linguistic'], cost: 0.5, capacity: 5000 },
];
export const protocolOf = (id: VerificationProtocol): ProtocolDefinition => {
  const protocol = VERIFICATION_PROTOCOLS.find(p => p.id === id);
  if (!protocol) throw new Error(`Unknown verification protocol: ${id}`);
  return protocol;
};
export const bounded = (value: number) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
export function verificationDice(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}
export interface VerificationClaim { id: string; kind: ClaimKind; communityId: string; parties: readonly string[] }
export interface PressureObservation {
  id: string; claimId: string; uncertainty: Uncertainty;
  /** Intensity and frequency are separate; disasters amplify intensity only. */
  intensity: number; recurrence: number; amplifier: number; value: number;
}
export interface VerificationAgent {
  id: string; communityId: string; skill: number; incentive: number;
  /** Explicit contact/access supplied by the caller, not a universal dictionary. */
  knownFormIds: readonly string[];
}
export interface VerificationEnvironment {
  claims: readonly VerificationClaim[]; observations: readonly PressureObservation[];
  agents: readonly VerificationAgent[]; capabilities: readonly Capability[];
  population: number; resources: number; maintenance: number;
  decay: EvidenceVector; explanationDecay: number;
  /** An explicit observed destructive episode, not an implicit age threshold. */
  disturbance?: { id: string; severity: number };
}
export interface HistoricalForm {
  id: string; claimId: string; communityId: string; creatorId: string; bornYear: number;
  parentIds: readonly string[]; originObservationId: string; originatingPressure: Uncertainty;
  protocol: VerificationProtocol; currentFunction: ClaimKind;
  /** These are surviving explanations, not objective causal provenance. */
  currentExplanation: readonly string[]; explanationStrength: number;
  evidence: EvidenceVector; attention: number; value: number; integrity: number;
  exploitKnowledge: Readonly<Record<string, number>>; pendingCrack?: Uncertainty;
}
export interface VerificationEpisode {
  id: string; year: number; kind: 'birth' | 'repair' | 'exploit' | 'capture' | 'retire' | 'disturbance';
  formId: string; actorId?: string; sourceId: string; parentIds: readonly string[];
  uncertainty?: Uncertainty;
  /** Store the actual decision inputs; later lenses never regenerate a motive. */
  basis: { pressure: number; value: number; cost: number; knowledge?: number; payoff?: number };
}
export interface VerificationState {
  version: 1; seed: string; year: number;
  forms: readonly HistoricalForm[]; episodes: readonly VerificationEpisode[];
  observations: readonly (PressureObservation & { year: number })[];
  claims: readonly VerificationClaim[]; active: Readonly<Record<string, string>>;
}
export function beginVerification(seed: string, year = 0): VerificationState {
  if (!seed || !Number.isSafeInteger(year)) throw new Error('Explicit seed and active year required');
  return { version: 1, seed, year, forms: [], episodes: [], observations: [], claims: [], active: {} };
}
export function pressureMagnitude(p: PressureObservation): number { return bounded(p.intensity * p.recurrence * Math.max(0, p.amplifier)); }
export function selectProtocol(env: VerificationEnvironment, uncertainty: Uncertainty, pressure: number, value: number, excluded?: VerificationProtocol, minimumCapacity = 0): ProtocolDefinition | undefined {
  return VERIFICATION_PROTOCOLS.filter(p => p.id !== excluded && p.capacity > minimumCapacity && p.requires.every(c => env.capabilities.includes(c)) && p.solves.includes(uncertainty))
    .map(p => ({ p, score: pressure * value * (0.5 + Math.min(1, p.capacity / Math.max(1, env.population))) - p.cost / Math.max(0.1, env.resources) }))
    .filter(p => p.score > 0.025).sort((a, b) => b.score - a.score || a.p.id.localeCompare(b.p.id))[0]?.p;
}
const blankEvidence = (): EvidenceVector => ({ material: 0, spatial: 0, procedural: 0, linguistic: 0 });
function validateEnvironment(state: VerificationState, env: VerificationEnvironment) {
  for (const [label, ids] of [['claim', env.claims.map(c => c.id)], ['observation', env.observations.map(o => o.id)], ['agent', env.agents.map(a => a.id)]] as const) {
    if (ids.some(id => !id) || new Set(ids).size !== ids.length) throw new Error(`Duplicate or empty ${label} identity`);
  }
  const claims = new Map(env.claims.map(c => [c.id, c]));
  const prior = new Map(state.claims.map(c => [c.id, c]));
  for (const c of env.claims) {
    const old = prior.get(c.id);
    if (old && (old.kind !== c.kind || old.communityId !== c.communityId || old.parties.join('\0') !== c.parties.join('\0'))) throw new Error('Claim identity cannot drift');
  }
  const sources = new Set(state.observations.map(o => o.id));
  for (const o of env.observations) {
    if (!claims.has(o.claimId) || sources.has(o.id)) throw new Error('Observation must be new and reference a supplied claim');
    if (![o.intensity, o.recurrence, o.value].every(v => Number.isFinite(v) && v >= 0 && v <= 1) || !Number.isFinite(o.amplifier) || o.amplifier < 0) throw new Error('Invalid pressure observation');
  }
  if (!Number.isFinite(env.population) || env.population < 0 || !Number.isFinite(env.resources) || env.resources < 0 ||
    ![env.maintenance, env.explanationDecay, ...Object.values(env.decay)].every(v => Number.isFinite(v) && v >= 0 && v <= 1)) throw new Error('Invalid environment');
  if (env.disturbance && (!env.disturbance.id || !Number.isFinite(env.disturbance.severity) || env.disturbance.severity < 0 || env.disturbance.severity > 1)) throw new Error('Invalid disturbance');
  const formIds = new Set(state.forms.map(f => f.id));
  for (const a of env.agents) if (![a.skill, a.incentive].every(v => Number.isFinite(v) && v >= 0 && v <= 1) || a.knownFormIds.some(id => !formIds.has(id))) throw new Error('Invalid agent or unknown contact');
}
/** One synchronous active year. No calendar catch-up, no inevitable exploitation or automatic myth. */
export function stepVerification(state: VerificationState, env: VerificationEnvironment): VerificationState {
  validateEnvironment(state, env);
  const year = state.year + 1, active = { ...state.active }, episodes: VerificationEpisode[] = [];
  const agents = [...env.agents].sort((a, b) => a.id.localeCompare(b.id));
  const observations = new Map<string, PressureObservation>();
  for (const o of [...env.observations].sort((a, b) => a.id.localeCompare(b.id))) {
    const previous = observations.get(o.claimId);
    if (!previous || pressureMagnitude(o) > pressureMagnitude(previous)) observations.set(o.claimId, o);
  }
  const emit = (kind: VerificationEpisode['kind'], f: HistoricalForm, sourceId: string, basis: VerificationEpisode['basis'], actorId?: string, uncertainty?: Uncertainty) => {
    episodes.push({ id: `${state.seed}:episode:${year}:${episodes.length}`, year, kind, formId: f.id, sourceId, parentIds: f.parentIds, basis, ...(actorId ? { actorId } : {}), ...(uncertainty ? { uncertainty } : {}) });
  };
  const forms = state.forms.map(old => {
    const isActive = state.active[old.claimId] === old.id;
    const observation = observations.get(old.claimId);
    const pressure = observation ? pressureMagnitude(observation) : 0;
    const value = isActive ? observation?.value ?? 0 : 0;
    const attention = isActive ? bounded(pressure * value) : 0;
    const shock = env.disturbance?.severity ?? 0;
    const evidence = blankEvidence();
    for (const channel of Object.keys(evidence) as PersistenceClass[]) {
      const maintenance = isActive && attention > 0.1 && protocolOf(old.protocol).requires.every(c => env.capabilities.includes(c)) ? env.maintenance * attention : 0;
      evidence[channel] = bounded(old.evidence[channel] * (1 - env.decay[channel] * (1 - maintenance)) * (1 - shock * (channel === 'material' ? 0.4 : channel === 'spatial' ? 0.2 : 0.9)));
    }
    const explanationStrength = bounded(old.explanationStrength * (1 - env.explanationDecay * (1 - env.maintenance * attention)) * (1 - shock));
    let f: HistoricalForm = { ...old, value, attention, evidence, explanationStrength, currentExplanation: explanationStrength >= 0.12 ? old.currentExplanation : [] };
    if (isActive && env.disturbance) emit('disturbance', f, env.disturbance.id, { pressure, value, cost: 0 });
    if (!isActive) return f;
    if (attention < 0.015 || Math.max(...Object.values(evidence)) < 0.05 || !protocolOf(f.protocol).requires.every(c => env.capabilities.includes(c))) {
      delete active[f.claimId];
      emit('retire', f, observation?.id ?? f.originObservationId, { pressure, value, cost: 0 });
      return f;
    }
    const protocol = protocolOf(f.protocol), exploitKnowledge = { ...f.exploitKnowledge };
    for (const agent of agents) {
      if (agent.communityId !== f.communityId || !agent.knownFormIds.includes(f.id)) continue;
      const knowledge = bounded((exploitKnowledge[agent.id] ?? 0) + agent.skill * attention * 0.08);
      exploitKnowledge[agent.id] = knowledge;
      const cost = protocol.cost + (1 - agent.skill) * 0.35;
      const payoff = value * agent.incentive - cost;
      if (knowledge < 0.6 || payoff <= 0 || !protocol.vulnerabilities.length) continue;
      if (verificationDice(`${state.seed}:${year}:${f.id}:${agent.id}:exploit`) >= knowledge * agent.skill * 0.2) continue;
      const crack = f.pendingCrack ?? protocol.vulnerabilities[Math.floor(verificationDice(`${state.seed}:${year}:${agent.id}:crack`) * protocol.vulnerabilities.length)];
      if (!crack) continue;
      const previousIntegrity = f.integrity;
      f = { ...f, pendingCrack: crack, integrity: Math.max(0, f.integrity - payoff * 0.5) };
      emit('exploit', f, observation?.id ?? f.originObservationId, { pressure, value, cost, knowledge, payoff }, agent.id, crack);
      if (previousIntegrity >= 0.5 && f.integrity < 0.5) emit('capture', f, observation?.id ?? f.originObservationId, { pressure, value, cost, knowledge, payoff }, agent.id, crack);
    }
    return { ...f, exploitKnowledge };
  });
  const byId = new Map(forms.map(f => [f.id, f]));
  const previousById = new Map(state.forms.map(f => [f.id, f]));
  for (const claim of [...env.claims].sort((a, b) => a.id.localeCompare(b.id))) {
    const observation = observations.get(claim.id);
    if (!observation) continue;
    const pressure = pressureMagnitude(observation), old = byId.get(active[claim.id] ?? '');
    // A discovered vulnerability is a second-order pressure. Scale overload is another one.
    const overload = old ? Math.max(0, env.population / protocolOf(old.protocol).capacity - 1) : 0;
    if (old && !old.pendingCrack && overload < 0.5) continue;
    // Do not let an exploit observed this year trigger a clairvoyant same-year repair.
    if (old?.pendingCrack && !previousById.get(old.id)?.pendingCrack) continue;
    const crack = old?.pendingCrack ?? observation.uncertainty;
    const candidate = selectProtocol(env, crack, bounded(pressure + (old?.pendingCrack ? 0.35 : overload * 0.1)), observation.value, old?.protocol,
      old && !old.pendingCrack ? protocolOf(old.protocol).capacity : 0);
    const creator = agents.find(a => a.communityId === claim.communityId && (!old || a.knownFormIds.includes(old.id)));
    if (!candidate || !creator) continue;
    // Real shared use can braid lineages; resemblance alone never manufactures a parent.
    const shared = forms.find(f => f.claimId !== claim.id && f.communityId === claim.communityId && f.protocol === candidate.id && active[f.claimId] === f.id && creator.knownFormIds.includes(f.id));
    const retired = !old ? [...forms].reverse().find(f => f.claimId === claim.id && creator.knownFormIds.includes(f.id)) : undefined;
    const parentIds = [...new Set([old?.id ?? retired?.id, shared?.id].filter((id): id is string => id !== undefined))];
    const evidence = blankEvidence();
    for (const channel of candidate.persistence) evidence[channel] = 1;
    const form: HistoricalForm = { id: `${state.seed}:form:${year}:${claim.id}`, claimId: claim.id, communityId: claim.communityId,
      creatorId: creator.id, bornYear: year, parentIds, originObservationId: observation.id, originatingPressure: crack,
      protocol: candidate.id, currentFunction: claim.kind, currentExplanation: [...candidate.solves], explanationStrength: 1,
      evidence, attention: pressure * observation.value, value: observation.value, integrity: 1, exploitKnowledge: {} };
    if (old) emit('retire', old, observation.id, { pressure, value: observation.value, cost: candidate.cost });
    forms.push(form); byId.set(form.id, form); active[claim.id] = form.id;
    emit(old || retired ? 'repair' : 'birth', form, observation.id, { pressure, value: observation.value, cost: candidate.cost }, creator.id, crack);
  }
  const claims = new Map(state.claims.map(c => [c.id, c]));
  for (const c of env.claims) claims.set(c.id, { ...c, parties: [...c.parties] });
  return { ...state, year, active, forms, claims: [...claims.values()], episodes: [...state.episodes, ...episodes], observations: [...state.observations, ...env.observations.map(o => ({ ...o, year }))] };
}