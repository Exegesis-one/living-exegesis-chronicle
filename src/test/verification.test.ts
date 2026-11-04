import { describe, expect, it } from 'vitest';
import { beginVerification, pressureMagnitude, PROTOCOL_IDS, protocolOf, selectProtocol, stepVerification, type VerificationEnvironment } from '@/lib/verification';
import { compareVerificationHomology } from '@/lib/lineage-homology';

const environment = (): VerificationEnvironment => ({
  claims: [{ id: 'claim', kind: 'marriage', communityId: 'hearth', parties: ['a', 'b'] }],
  observations: [{ id: 'observation:1', claimId: 'claim', uncertainty: 'quantity', intensity: 0.8, recurrence: 0.9, amplifier: 1, value: 1 }],
  agents: [{ id: 'a', communityId: 'hearth', skill: 1, incentive: 1, knownFormIds: [] }],
  capabilities: ['witness', 'mark', 'replicate', 'count', 'match', 'record'], population: 30, resources: 2, maintenance: 0.5,
  decay: { material: 0.001, spatial: 0.001, procedural: 0.003, linguistic: 0.004 }, explanationDecay: 0.03,
});
function advance(count: number, modify?: (env: VerificationEnvironment) => VerificationEnvironment) {
  let state = beginVerification('verification-tests');
  for (let year = 1; year <= count; year++) {
    const env = environment();
    env.observations = env.observations.map(o => ({ ...o, id: `observation:${year}` }));
    env.agents = env.agents.map(a => ({ ...a, knownFormIds: state.forms.map(f => f.id) }));
    state = stepVerification(state, modify ? modify(env) : env);
  }
  return state;
}
describe('offline verification physics', () => {
  it('keeps eight alternative protocols and an unresolved vulnerability for each', () => {
    expect(PROTOCOL_IDS).toHaveLength(8);
    for (const id of PROTOCOL_IDS) {
      const p = protocolOf(id);
      expect(p.vulnerabilities.length).toBeGreaterThan(0);
      expect(p.vulnerabilities.every(v => !p.solves.includes(v))).toBe(true);
    }
  });
  it('externalizes a general marriage claim with a matched token, not a debt-only medium', () => {
    const s = advance(1);
    expect(s.forms[0]?.protocol).toBe('matched_token');
    expect(s.forms[0]?.currentFunction).toBe('marriage');
    expect(s.forms[0]?.originObservationId).toBe('observation:1');
    expect(s.forms[0]?.creatorId).toBe('a');
  });
  it('makes capability absence block a solution rather than silently inventing a material', () => {
    const env = environment(); env.capabilities = ['witness'];
    expect(selectProtocol(env, 'quantity', 1, 1)).toBeUndefined();
    expect(stepVerification(beginVerification('absence'), env).forms).toHaveLength(0);
  });
  it('separates recurrence from intensity and treats catastrophe as an amplifier', () => {
    const p = environment().observations[0]; if (!p) throw new Error('Missing observation');
    expect(pressureMagnitude({ ...p, intensity: 0.2, recurrence: 0.5, amplifier: 1 })).toBe(0.1);
    expect(pressureMagnitude({ ...p, intensity: 0.2, recurrence: 0.5, amplifier: 3 })).toBeCloseTo(0.3);
    expect(pressureMagnitude({ ...p, recurrence: 0, amplifier: 100 })).toBe(0);
  });
  it('is deterministic, immutable and preserves every executed source', () => {
    expect(advance(160)).toEqual(advance(160));
    const s = advance(1), before = JSON.stringify(s), env = environment();
    env.observations = env.observations.map(o => ({ ...o, id: 'observation:2' }));
    stepVerification(s, env); expect(JSON.stringify(s)).toBe(before);
    const ids = new Set(advance(160).observations.map(o => o.id));
    expect(advance(160).episodes.every(e => ids.has(e.sourceId))).toBe(true);
  });
  it('requires access, discovery and positive payoff before exploitation', () => {
    expect(advance(180, env => ({ ...env, agents: env.agents.map(a => ({ ...a, knownFormIds: [] })) })).episodes.some(e => e.kind === 'exploit')).toBe(false);
    expect(advance(180, env => ({ ...env, agents: env.agents.map(a => ({ ...a, incentive: 0 })) })).episodes.some(e => e.kind === 'exploit')).toBe(false);
    const exploits = advance(180).episodes.filter(e => e.kind === 'exploit');
    expect(exploits.length).toBeGreaterThan(0);
    expect(exploits.every(e => (e.basis.knowledge ?? 0) >= 0.6 && (e.basis.payoff ?? 0) > 0 && e.actorId === 'a')).toBe(true);
  });
  it('lets payoff collapse retire an institution while its form outlasts explanation', () => {
    let s = advance(1);
    for (let year = 2; year <= 150; year++) {
      const env = environment();
      env.observations = env.observations.map(o => ({ ...o, id: `observation:${year}`, value: 0 }));
      env.agents = [];
      s = stepVerification(s, env);
    }
    expect(Object.values(s.active)).toHaveLength(0);
    expect(s.forms[0]?.evidence.material).toBeGreaterThan(0.8);
    expect(s.forms[0]?.explanationStrength).toBeLessThan(0.12);
    expect(s.forms[0]?.currentExplanation).toEqual([]);
    expect(s.forms[0]?.originObservationId).toBe('observation:1');
  });
  it('does not alternate inferior protocols annually when scale exceeds every available capacity', () => {
    const state = advance(100, env => ({ ...env, population: 2000, agents: env.agents.map(a => ({ ...a, incentive: 0 })) }));
    expect(state.forms).toHaveLength(1);
    expect(state.forms[0]?.protocol).toBe('matched_token');
  });
  it('allows repeated unclosed exploitation to capture a protocol rather than repairing by omniscience', () => {
    const state = advance(200);
    const first = state.episodes.find(e => e.kind === 'exploit');
    expect(first).toBeDefined();
    expect(state.episodes.some(e => e.kind === 'capture')).toBe(true);
    expect(state.episodes.filter(e => e.kind === 'repair').every(e => !first || e.year > first.year)).toBe(true);
  });
  it('rejects fabricated contact, reused observations and identity-swapped claims', () => {
    const s = advance(1), env = environment();
    expect(() => stepVerification(s, env)).toThrow('new');
    env.observations = env.observations.map(o => ({ ...o, id: 'observation:2' }));
    expect(() => stepVerification(s, { ...env, agents: [{ ...env.agents[0], id: 'a', communityId: 'hearth', skill: 1, incentive: 1, knownFormIds: ['fabricated'] }] })).toThrow('contact');
    expect(() => stepVerification(s, { ...env, claims: env.claims.map(c => ({ ...c, kind: 'debt' })) })).toThrow('identity');
  });
  it('finds blind procedural/material homology without names, titles or hidden parent IDs', () => {
    const result = compareVerificationHomology({ geometry: ['complementary-fracture'], operations: ['divide', 'mark', 'retain', 'reunite', 'match'], evidence: { material: 1, spatial: 0, procedural: 1, linguistic: 0 } });
    expect(result[0]?.protocol).toBe('matched_token'); expect(result[0]?.support).toBe(1);
    expect(compareVerificationHomology({ geometry: [], operations: [], evidence: { material: 1, spatial: 1, procedural: 0, linguistic: 0 } })).toEqual([]);
  });
});