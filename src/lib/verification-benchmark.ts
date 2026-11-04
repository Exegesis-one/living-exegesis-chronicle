/** Reproducible standalone worlds: synthetic inputs, NOT demographic/biological simulation. */
import { beginVerification, stepVerification, verificationDice, type Capability, type ClaimKind, type EvidenceVector, type Uncertainty, type VerificationEnvironment, type VerificationState } from './verification';
import { deriveHistoricity, type HistoricityProfile } from './historicity';
export const BENCHMARK_EPOCHS = [60, 400, 500, 1000, 1200, 2000] as const;
const CAPABILITIES: readonly Capability[] = ['witness', 'mark', 'replicate', 'count', 'match', 'record', 'enclose', 'accredit', 'measure', 'network', 'forecast'];
const UNCERTAINTIES: readonly Uncertainty[] = ['identity', 'quantity', 'tampering', 'collusion', 'access', 'sampling'];
const CLAIM_KINDS: readonly ClaimKind[] = ['debt', 'ownership', 'labour', 'marriage', 'tribute', 'boundary', 'title', 'precedent'];
export interface VerificationBenchmark { seed: string; profiles: HistoricityProfile[]; state: VerificationState }
export function generatedVerificationEnvironment(state: VerificationState): VerificationEnvironment {
  const dice = (key: string) => verificationDice(`${state.seed}:${key}`), year = state.year + 1;
  const communityId = `${state.seed}:community`;
  // Fixed capabilities encode substrate limits; time alone does not invent missing affordances.
  const capabilities = CAPABILITIES.filter(c => c === 'witness' || dice(`capability:${c}`) > 0.25);
  const claims = CLAIM_KINDS.slice(0, 2 + Math.floor(dice('claims') * 7)).map((kind, i) => ({ id: `${state.seed}:claim:${i}`, kind, communityId, parties: [`${state.seed}:agent:0`, `${state.seed}:agent:1`] }));
  const basePopulation = 8 + Math.floor(dice('population') * 600);
  const period = 30 + Math.floor(dice('period') * 170);
  const phase = 0.5 + 0.5 * Math.sin(year / period * Math.PI * 2);
  const disturbance = dice(`year:${year}:disturbance`) < dice('disturbance-frequency') * 0.008;
  const observations = claims.map((claim, i) => ({ id: `${claim.id}:observation:${year}`, claimId: claim.id,
    uncertainty: UNCERTAINTIES[Math.floor(dice(`uncertainty:${i}:${Math.floor(year / 35)}`) * UNCERTAINTIES.length)] ?? 'identity',
    intensity: 0.08 + dice(`intensity:${i}`) * 0.5 + phase * 0.2,
    recurrence: 0.1 + dice(`recurrence:${i}`) * 0.9, amplifier: disturbance ? 2 : 1,
    // Payoff can collapse without destroying its prior material solution.
    value: Math.max(0, (0.1 + dice(`value:${i}`) * 0.9) * (dice(`market:${i}:${Math.floor(year / 70)}`) > 0.12 ? 1 : 0.015)) }));
  const agents = Array.from({ length: 3 }, (_, i) => ({ id: `${state.seed}:agent:${i}`, communityId,
    skill: 0.3 + dice(`skill:${i}`) * 0.7, incentive: dice(`incentive:${i}`),
    // Access is explicitly acquired from community participation in this laboratory, not free NPC knowledge.
    knownFormIds: state.forms.filter(f => f.communityId === communityId && dice(`contact:${i}:${f.id}`) > 0.12).map(f => f.id) }));
  const durability = 0.1 + dice('durability') * 0.9;
  const decay: EvidenceVector = { material: 0.0003 + (1 - durability) * 0.003,
    spatial: 0.0002 + (1 - durability) * 0.001, procedural: 0.001 + dice('procedure-decay') * 0.009, linguistic: 0.002 + dice('language-decay') * 0.015 };
  return { claims, observations, agents, capabilities, population: basePopulation * (0.75 + phase * 0.5), resources: 0.25 + dice('resources') * 2,
    maintenance: dice('maintenance'), decay, explanationDecay: 0.008 + dice('explanation-decay') * 0.03,
    ...(disturbance ? { disturbance: { id: `${state.seed}:disturbance:${year}`, severity: 0.3 + dice(`shock:${year}`) * 0.6 } } : {}) };
}
/** Controlled fictional reference. Scheduled inputs are declared, outcomes are not assigned. */
export function keldMarginEnvironment(state: VerificationState): VerificationEnvironment {
  const year = state.year + 1, communityId = 'keld-margin';
  const capabilities = year < 80 ? CAPABILITIES.filter(c => !['network', 'forecast', 'measure', 'accredit'].includes(c)) : [...CAPABILITIES];
  const kinds: readonly ClaimKind[] = year < 100 ? ['debt', 'ownership'] : ['debt', 'ownership', 'marriage', 'tribute', 'boundary'];
  const claims = kinds.map(kind => ({ id: `keld:${kind}`, kind, communityId, parties: ['keeper', 'trader'] }));
  const observations = claims.map(c => ({ id: `${c.id}:${year}`, claimId: c.id,
    uncertainty: (year < 80 ? 'quantity' : year < 180 ? 'collusion' : year < 260 ? 'tampering' : 'access') as Uncertainty,
    intensity: 0.7, recurrence: 0.9, amplifier: year === 260 ? 2 : 1,
    value: year >= 300 && (c.kind === 'debt' || c.kind === 'ownership') ? 0.005 : 0.95 }));
  return { claims, observations, capabilities, population: year < 80 ? 35 : year < 260 ? 300 : 60, resources: 2, maintenance: 0.5,
    agents: ['keeper', 'trader'].map((id, i) => ({ id, communityId, skill: 0.95, incentive: i ? 1 : 0,
      knownFormIds: state.forms.map(f => f.id) })),
    decay: { material: 0.0005, spatial: 0.0003, procedural: 0.002, linguistic: 0.004 }, explanationDecay: 0.012,
    ...(year === 260 ? { disturbance: { id: 'keld:declared-collapse:260', severity: 0.7 } } : {}) };
}
export function runVerificationBenchmark(seed: string, epochs: readonly number[] = BENCHMARK_EPOCHS, environment = generatedVerificationEnvironment): VerificationBenchmark {
  if (!epochs.length || epochs.some(y => !Number.isSafeInteger(y) || y < 1)) throw new Error('Positive integer epochs required');
  const checkpoints = new Set(epochs), end = Math.max(...epochs), profiles: HistoricityProfile[] = [];
  let state = beginVerification(seed);
  for (let year = 1; year <= end; year++) {
    state = stepVerification(state, environment(state));
    if (checkpoints.has(year)) profiles.push(deriveHistoricity(state));
  }
  return { seed, profiles, state };
}