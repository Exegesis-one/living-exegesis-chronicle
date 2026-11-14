import { describe, expect, it } from 'vitest';
import { shapeAttachment, attachOf, markTaking, resentOf, attemptScore, fadeCharacter } from '@/lib/native-psyche';
import { contest } from '@/lib/native-power';
import type { NativeCivilization } from '@/lib/native-civilization';

const person = (id: string, siteId: string, extra = {}) => ({ id, name: id, nameParents: [], siteId, ancestorId: 'a', originEpisodeId: 'e', known: {}, stories: [], games: [], health: 1, store: 0, ...extra });
const world = (people: any[]): NativeCivilization => ({ version: 1, descent: { radiation: { nodes: [], sapientId: 'x' } } as any, sites: [{ id: 'A' }, { id: 'B' }] as any, people, episodes: [], practices: [], records: [], ticks: 500, replayComplete: true, notebook: [] } as any);

describe('character from what happens', () => {
  it('early warmth makes a secure child, early coldness an insecure one, and youth ends', () => {
    const warm = person('w', 'A') as any, cold = person('c', 'A') as any, grown = person('g', 'A') as any;
    for (let i = 0; i < 60; i++) { shapeAttachment(warm, 0.9, true); shapeAttachment(cold, -0.9, true); shapeAttachment(grown, -0.9, false); }
    expect(attachOf(warm)).toBeGreaterThan(0.8); expect(attachOf(cold)).toBeLessThan(0.2); expect(attachOf(grown)).toBe(0.5);
  });
  it('being taken from a weak host breeds more grievance than from a strong one, and it fades slowly', () => {
    const t = person('t', 'B') as any, weak = person('w', 'A') as any, strong = person('s', 'A') as any;
    markTaking(t, weak, 0.5, 2, 0.1); markTaking(t, strong, 0.5, 2, 1.0);
    expect(resentOf(weak)).toBeGreaterThan(resentOf(strong)); expect(weak.willShift).toBeLessThan(0); expect(t.willShift).toBeGreaterThan(0);
    const r0 = resentOf(weak); fadeCharacter(weak); expect(resentOf(weak)).toBeLessThan(r0); expect(resentOf(weak)).toBeGreaterThan(r0 * 0.99);
  });
  it('only a driven visitor tries: a content, secure one does not take, a resentful insecure one does', () => {
    const w = world([]);
    const calm = person('c', 'B', { attach: 0.95, willShift: -0.4 }) as any, driven = person('d', 'B', { attach: 0.1, resent: 0.8, willShift: 0.3 }) as any;
    expect(attemptScore(w, driven, 3)).toBeGreaterThan(attemptScore(w, calm, 3));
    const host = person('h', 'A', { store: 3 }) as any, w2 = world([calm, driven, host]);
    expect(contest(w2, calm, host, 'A', 1)).toBeUndefined();
    expect(contest(w2, driven, host, 'A', 1)).toBeDefined();
  });
});
