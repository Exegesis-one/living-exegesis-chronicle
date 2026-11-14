import { describe, expect, it } from 'vitest';
import { evaluateOperatorPredictions, observedOperatorCandidates, traceOperatorHistory } from '@/lib/interpretive-operators';
import type { NativeCivilization, NativePerson, NativeReceipt } from '@/lib/native-civilization';
import type { UnforcedAnomaly } from '@/lib/world-thread-types';

const person = (id = 'a'): NativePerson => ({ id, name: id, nameParents: [], siteId: 's', ancestorId: 'anc', originEpisodeId: 'origin', known: {}, stories: [], games: [], posits: [] });
const receipt = (tick: number, response: NativeReceipt['response'] = 'repair', gameId = 'work'): NativeReceipt => ({ id: `e${tick}`, tick, actor: 'a', listener: 'b', gameId, referent: 'ground', parentIds: [], form: ['ba'], received: ['ba'], success: response !== 'repair', effort: 1, response, outcome: 0 });
const world = (p: NativePerson, episodes: NativeReceipt[]): NativeCivilization => ({ people: [p, person('b')], episodes, ticks: 12000, takings: [], sites: [], practices: [], records: [] }) as unknown as NativeCivilization;
const qualify = (p: NativePerson, e: NativeReceipt) => p.posits?.push({ id: `p${e.tick}`, aboutId: p.id, state: 'unattending', episodeId: e.id, grounds: [e.id] });

describe('interpretive strategy survival (analytical only)', () => {
  it('predicts from the prior prefix, never the current observed move', () => {
    const p = person(), e = receipt(1); qualify(p, e);
    const trace = traceOperatorHistory(world(p, [e]), p);
    expect(trace.applications[0]?.predicted).toBeUndefined();
    expect(trace.applications[0]?.observedCandidates).toEqual(['Qualification']);
    expect(trace.states.find(s => s.operator === 'Qualification')?.availability).toBe(1);
  });
  it('keeps reinforcement and friction separate and scopes feedback to the prior practice', () => {
    const p = person(), first = receipt(1), es = [first, receipt(2, 'coordinate', 'other'), receipt(3, 'coordinate'), receipt(4)]; qualify(p, first);
    const t = traceOperatorHistory(world(p, es), p);
    const q = t.states.find(s => s.operator === 'Qualification');
    expect(q?.reinforcement).toBe(1); expect(q?.friction).toBe(1);
    expect(t.applications[1]?.feedback).toBeUndefined();
    expect(t.applications[2]?.feedback?.operator).toBe('Qualification');
    expect(q?.reachability).toBeCloseTo((q?.availability ?? 0) + (q?.lubrication ?? 0) - 0.5);
  });
  it('dates received availability at the telling, not the story event', () => {
    const p = person(), old = { ...receipt(1, 'repeat'), actor: 'b', listener: 'c' }, contact = receipt(10, 'coordinate');
    p.stories.push({ id: 'telling', episodeId: old.id, fromId: 'b', parentIds: ['old-story', contact.id], kind: 'received', retainedForm: ['ba'], explanationHeld: false });
    const w = world(p, [old, contact]);
    expect(traceOperatorHistory(w, p, { throughTick: 9 }).states.every(s => s.availability === 0)).toBe(true);
    expect(traceOperatorHistory(w, p).states.find(s => s.operator === 'Ritual Preservation')?.sourceIds).toContain('telling');
  });
  it('does not turn takings into observed suspicion or backdate current emotions', () => {
    const p = person(), w = world(p, [receipt(2)]);
    w.takings = [{ id: 't', tick: 1, hostId: 'a', takerId: 'b', amount: 1, fromSite: 'q', atSite: 's' }];
    const before = traceOperatorHistory(w, p);
    p.attach = 1; p.resent = 100; p.craft = 1; p.trials = 100;
    expect(traceOperatorHistory(w, p)).toEqual(before);
    expect(before.states.find(s => s.operator === 'Genealogical Suspicion')?.availability).toBe(1);
    expect(before.applications[0]?.observedCandidates).not.toContain('Genealogical Suspicion');
  });
  it('repeated failure strains and exhausts a modelled habit without claiming a historical rupture', () => {
    const p = person(), es = Array.from({ length: 14 }, (_, i) => receipt(i + 1)); es.forEach(e => qualify(p, e));
    const t = traceOperatorHistory(world(p, es), p);
    const q = t.states.find(s => s.operator === 'Qualification');
    expect(q?.friction).toBe(13); expect(q?.status).toBe('Exhausted');
    expect(t.transitions.find(x => x.to === 'Strained')?.tick).toBe(6);
    expect(t.transitions.find(x => x.to === 'Exhausted')?.tick).toBe(13);
    expect(t.transitions.every(x => x.basis === 'modelled')).toBe(true);
  });
  it('charges one friction for a receipt even when several anomalies describe it', () => {
    const p = person(), first = receipt(1), es = [first, receipt(2, 'coordinate')]; qualify(p, first);
    const anomalies = ['x', 'y'].map(id => ({ id, holderId: 'a', contradiction: { receiptId: 'e2' } })) as UnforcedAnomaly[];
    expect(traceOperatorHistory(world(p, es), p, { anomalies }).states.find(s => s.operator === 'Qualification')?.friction).toBe(1);
  });
  it('does not infer return to origins from an arbitrary old citation', () => {
    const p = person(), old = receipt(1), changed = { ...receipt(2), form: ['de'] }, returned = { ...receipt(3), parentIds: ['e1', 'e2'] };
    const w = world(p, [old, changed, returned]);
    expect(observedOperatorCandidates(w, p, { ...returned, parentIds: ['e1'] })).not.toContain('Return to Origins');
    expect(observedOperatorCandidates(w, p, returned)).toContain('Return to Origins');
  });
  it('preserves historical-prefix results despite adding future records, sparse gaps and the input itself', () => {
    const p = person(), e = receipt(1); qualify(p, e); const w = world(p, [e]);
    const before = JSON.stringify(w), prefix = traceOperatorHistory(w, p, { throughTick: 1 });
    expect(JSON.stringify(w)).toBe(before);
    const late = receipt(100); w.episodes.push(late); qualify(p, late);
    expect(traceOperatorHistory(w, p, { throughTick: 1 })).toEqual(prefix);
    expect(traceOperatorHistory(world(person(), []), person()).states.every(s => s.status === 'Unavailable')).toBe(true);
  });
  it('evaluates independent held-out proxies rather than its own deployments', () => {
    const p = person(), es = [receipt(1), receipt(9001)]; es.forEach(e => qualify(p, e));
    const t = traceOperatorHistory(world(p, es), p); const audit = evaluateOperatorPredictions(t);
    expect(audit.evaluated).toBe(1); expect(audit.correct).toBe(1); expect(audit.majorityCorrect).toBe(1);
    const heldOut = t.applications[1];
    if (!heldOut) throw new Error('Missing held-out application');
    heldOut.observedCandidates = ['Ritual Preservation'];
    expect(evaluateOperatorPredictions(t).correct).toBe(0);
  });
});