import { describe, expect, it } from 'vitest';
import { ConsultationIndex, EXPLORATION_SHARE, ROUTING_WEIGHTS } from '@/lib/consultation-routing';
import type { NativeCivilization, NativePerson, NativeReceipt } from '@/lib/native-civilization';
const person = (id: string): NativePerson => ({ id, name: id, nameParents: [], siteId: 's', ancestorId: 'root', originEpisodeId: 'origin', known: {}, stories: [], games: [] });
const a = person('a'), b = person('b'), c = person('c');
const world = { bonds: [], episodes: [], people: [a, b, c] } as unknown as NativeCivilization;
const receipt = (actor: string, listener: string): NativeReceipt => ({ id: `${actor}:${listener}`, tick: 1, actor, listener, referent: 'tool', gameId: 'g', parentIds: [], form: [], received: [], success: true, effort: 1, response: 'coordinate', outcome: 1 });
describe('minimal history-aware routing', () => {
  it('uses exactly 0.5 trust, 0.3 competence and 0.2 kinship', () => {
    expect(ROUTING_WEIGHTS).toEqual({ trust: 0.5, competence: 0.3, kinship: 0.2 });
    const index = new ConsultationIndex([receipt('b', 'a')]);
    expect(index.features(world, a, { ...b, parentIds: ['a'] })).toEqual({ trust: 1, competence: 1, kinship: 1, attractiveness: 1 });
    expect(index.features(world, a, b).attractiveness).toBe(0.8);
  });
  it('cannot read demonstrations the observer did not witness', () => {
    const index = new ConsultationIndex([receipt('b', 'c')]);
    expect(index.features(world, a, b).competence).toBe(0); expect(index.features(world, c, b).competence).toBe(1);
  });
  it('keeps uniform accidental encounters even with a maximally preferred partner', () => {
    const index = new ConsultationIndex([receipt('b', 'a')]);
    expect(EXPLORATION_SHARE).toBe(0.15);
    expect(index.choose(world, a, [b, c], 0.14)?.person.id).toBe('c');
    expect(index.choose(world, a, [b, c], 0.9)?.person.id).toBe('b');
  });
  it('falls back to Brownian choice without evidence and handles empty sites', () => {
    const index = new ConsultationIndex([]);
    expect(index.choose(world, a, [b, c], 0.8)?.person.id).toBe('c'); expect(index.choose(world, a, [], 0.5)).toBeUndefined();
  });
  it('does not equate successful repetition with material competence', () => {
    const index = new ConsultationIndex([{ ...receipt('b', 'a'), response: 'repeat', outcome: 0 }]);
    expect(index.features(world, a, b).attractiveness).toBe(0);
  });
});