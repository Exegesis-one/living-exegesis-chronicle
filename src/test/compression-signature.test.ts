import { describe, expect, it } from 'vitest';
import { compressionSignature, readEventThroughLens } from '@/lib/compression-signature';
import type { NativeCivilization, NativePerson, NativeReceipt } from '@/lib/native-civilization';
import type { ContestedCause } from '@/lib/contested-causes';
import type { UnforcedAnomaly } from '@/lib/world-thread-types';

const receipt = (id: string, tick: number, actor = 'a', listener = 'b'): NativeReceipt => ({ id, tick, actor, listener, referent: 'ground', gameId: 'work', parentIds: [], form: ['ba'], received: ['ba'], success: false, effort: 1, response: 'repair', outcome: 0 });
const person = (): NativePerson => ({ id: 'a', name: 'A', nameParents: [], siteId: 'site', ancestorId: 'ancestor', originEpisodeId: 'e1', known: {}, stories: [], games: [],
  etiologies: [{ id: 'why', practiceId: 'work', causeKind: 'teller', causeId: 'b', grounds: ['e1'] }] });
const world = (p = person()): NativeCivilization => ({ people: [p], episodes: [receipt('e1', 1), receipt('e2', 2), receipt('e3', 3, 'b', 'c')] }) as NativeCivilization;

describe('analytical compression lens', () => {
  it('does not grant access to an unwitnessed event without a receipt', () => {
    const w = world(), p = person();
    expect(readEventThroughLens(w, p, receipt('e3', 3, 'b', 'c'))).toBeUndefined();
    p.stories.push({ id: 'story', episodeId: 'e3', fromId: 'b', parentIds: [], kind: 'received', retainedForm: ['ba'], explanationHeld: false });
    const reading = readEventThroughLens(w, p, receipt('e3', 3, 'b', 'c'));
    expect(reading?.access).toBe('received');
    expect(reading?.explanation).toBe('lost');
    expect(reading?.storyIds).toEqual(['story']);
  });
  it('does not backdate an attribution supported by a future or missing ground', () => {
    const p = person(), w = world(p);
    p.etiologies = [{ id: 'late', practiceId: 'work', causeKind: 'material', causeId: 'ground', grounds: ['e2'] }];
    expect(readEventThroughLens(w, p, receipt('e1', 1))?.interpretations).toEqual([]);
    expect(readEventThroughLens(w, p, receipt('e2', 2))?.interpretations.map(x => x.recordId)).toEqual(['late']);
    p.etiologies = [{ id: 'late', practiceId: 'work', causeKind: 'material', causeId: 'ground', grounds: ['missing'] }];
    expect(readEventThroughLens(w, p, receipt('e2', 2))?.interpretations).toEqual([]);
  });
  it('counts each archived anomaly once and cites concrete records without claiming self-blame', () => {
    const p = person(), w = world(p);
    const anomaly = { id: 'a1', holderId: 'a', etiologyId: 'why', kind: 'GROUND_DIVERGENCE', expectation: { causeId: 'b' }, contradiction: { receiptId: 'e2', tick: 2 } } as UnforcedAnomaly;
    const cause = { anomalies: [anomaly] } as ContestedCause;
    const s = compressionSignature(w, p, [cause, cause]);
    expect(s.contradictions).toBe(1);
    expect(s.groundDivergences).toBe(1);
    expect(s.attribution.find(x => x.label === 'teller')).toEqual({ label: 'teller', count: 1, denominator: 1, sourceIds: ['why'] });
    expect(s.strategies[0]?.sourceIds).toEqual(['e2']);
  });
  it('keeps sparse lives unknown and leaves the saved world untouched', () => {
    const p = person(); p.etiologies = [];
    const w = world(p), before = JSON.stringify(w);
    const s = compressionSignature(w, p, []);
    expect(s.disposition.attachment).toBeUndefined();
    expect(s.attribution.every(x => x.denominator === 0)).toBe(true);
    expect(s.gaps).toContain('No recorded birth or childhood for this founder.');
    expect(JSON.stringify(w)).toBe(before);
  });
  it('keeps parent death separate from personal memory', () => {
    const p = person(); p.parentIds = ['b'];
    const w = world(p); w.records = []; w.people.push({ ...person(), id: 'b', diedAt: 2 });
    const s = compressionSignature(w, p, []);
    expect(s.traces[0]?.kind).toBe('Recorded parent died; personal response unknown');
    expect(s.events.some(x => x.eventId === 'relationship-death:b')).toBe(false);
  });
});