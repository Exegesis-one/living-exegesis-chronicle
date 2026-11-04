import { describe, expect, it } from 'vitest';
import { beginVerification, type HistoricalForm } from '@/lib/verification';
import { deriveHistoricity, lineageDepths } from '@/lib/historicity';
import { runVerificationBenchmark, keldMarginEnvironment } from '@/lib/verification-benchmark';
const form = (id: string, year: number, parentIds: string[] = []): HistoricalForm => ({ id, bornYear: year, parentIds,
  claimId: 'claim', communityId: 'community', creatorId: 'keeper', originObservationId: 'reference:pressure', originatingPressure: 'quantity',
  protocol: 'matched_token', currentFunction: 'debt', currentExplanation: ['identity', 'quantity'], explanationStrength: 1,
  evidence: { material: 1, spatial: 0, procedural: 1, linguistic: 0 }, attention: 1, value: 1, integrity: 1, exploitKnowledge: {} });
describe('derived historicity profiles', () => {
  it('does not reward clock time or decorative copying with historical depth', () => {
    const s = { ...beginVerification('reference'), forms: [form('a', 1), form('b', 2, ['a']), form('c', 3, ['b'])] };
    expect(lineageDepths(s).get('c')).toBe(1);
    expect(deriveHistoricity(s).lineageProductivity).toBe(0);
    expect(deriveHistoricity({ ...s, year: 2000 })).toEqual({ ...deriveHistoricity(s), year: 2000 });
  });
  it('counts changed protocols/functions and braids without double-counting copied outcomes', () => {
    const a = form('a', 1), b = { ...form('b', 2, ['a']), currentFunction: 'marriage' as const }, c = { ...form('c', 3, ['b', 'a']), protocol: 'audit_network' as const };
    expect(lineageDepths({ ...beginVerification('braid'), forms: [c, a, b] }).get('c')).toBe(3);
    expect(deriveHistoricity({ ...beginVerification('braid'), forms: [a, b, c] }).genealogicalDensity).toBe(1);
  });
  it('allows high persistence without mystery when explanation stays intact', () => {
    const profile = deriveHistoricity({ ...beginVerification('known'), forms: [form('a', 1)], active: { claim: 'a' } });
    expect(profile.interpretiveDistance).toBe(0); expect(profile.fossilizationRate).toBe(0);
    expect(profile.regime).toBe('static_equilibrium');
  });
  it('requires surviving discriminating evidence, not hidden ancestry, for recoverability', () => {
    const a = form('a', 1), b = { ...form('b', 2, ['a']), currentFunction: 'marriage' as const };
    const s = { ...beginVerification('lost'), forms: [a, b] };
    const known = deriveHistoricity(s);
    const lost = deriveHistoricity({ ...s, forms: s.forms.map(f => ({ ...f, evidence: { material: 0.1, spatial: 0, procedural: 0, linguistic: 0 } })) });
    expect(lost.scholarRecoverability).toBeLessThan(known.scholarRecoverability);
    expect(lost.maximumTraceDepth).toBe(known.maximumTraceDepth);
    expect(lost.historicalYield).toBeLessThan(known.historicalYield);
  });
  it('rejects missing parents and retrospective/cyclic ancestry', () => {
    expect(() => lineageDepths({ ...beginVerification('bad'), forms: [form('b', 2, ['missing'])] })).toThrow('parent');
    expect(() => lineageDepths({ ...beginVerification('bad'), forms: [form('a', 2), form('b', 1, ['a'])] })).toThrow('predate');
  });
  it('keeps empty-state metrics finite and refuses an invented historical past', () => {
    const p = deriveHistoricity(beginVerification('empty', 2000));
    expect(p.traceDepth).toBe(0); expect(p.historicalYield).toBe(0);
    expect(Object.values(p).filter(v => typeof v === 'number').every(Number.isFinite)).toBe(true);
  });
  it('executes the declared Keld-Margin collapse and preserves accountable ancestry', () => {
    const { state, profiles } = runVerificationBenchmark('keld-margin-reference-v1', [60, 260, 400], keldMarginEnvironment);
    expect(state.year).toBe(400);
    expect(state.episodes.some(e => e.kind === 'disturbance' && e.sourceId === 'keld:declared-collapse:260')).toBe(true);
    expect(state.episodes.some(e => e.kind === 'exploit')).toBe(true);
    expect(state.forms.some(f => f.parentIds.length > 0)).toBe(true);
    const ids = new Set(state.forms.map(f => f.id));
    expect(state.forms.every(f => f.parentIds.every(id => ids.has(id)))).toBe(true);
    expect(profiles.map(p => p.year)).toEqual([60, 260, 400]);
    expect(profiles[2]?.fossilizationRate).toBeGreaterThan(0);
  });
});