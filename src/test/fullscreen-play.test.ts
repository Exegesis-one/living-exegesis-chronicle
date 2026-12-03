import { describe, expect, it } from 'vitest';
import { canWalk, ticksFor } from '@/lib/play-rules';
import { leadsFromNote, parsePlayNotes, parsePlayRapport, playNotebookKey, playRapportKey, rememberPlayNote, rememberPlayRapport, type PlayNote } from '@/lib/play-notebook';
import { observeScene } from '@/lib/play-observation';
import type { NativeCivilization } from '@/lib/native-civilization';
import type { Stand } from '@/lib/places-of';
import { playWorld } from '@/lib/play-pack';

const note: PlayNote = { id: 'speech:a:0', kind: 'person', subjectId: 'a', speakerId: 'a', title: 'A', text: 'What I actually said.', tick: 12, sourceIds: ['contact:1'] };

describe('full-screen play rules', () => {
  it('walking, talking and pausing advance exactly zero ticks', () => {
    expect(ticksFor('walk')).toBe(0);
    expect(ticksFor('talk')).toBe(0);
    expect(ticksFor('pause')).toBe(0);
  });
  it('only explicit rest and sleep advance history', () => {
    expect(ticksFor('rest')).toBe(24);
    expect(ticksFor('sleep')).toBe(100);
    expect(canWalk('walk')).toBe(true);
    expect(canWalk('talk')).toBe(false);
    expect(canWalk('pause')).toBe(false);
    expect(canWalk('rest')).toBe(false);
    expect(canWalk('sleep')).toBe(false);
  });
  it('the notebook starts empty and records only supplied observations', () => {
    expect(parsePlayNotes(null)).toEqual([]);
    expect(parsePlayNotes('[{"id":"omniscient"}]')).toEqual([]);
    expect(rememberPlayNote([], note)).toEqual([note]);
  });
  it('repeated contact does not duplicate the same exact note', () => {
    const once = rememberPlayNote([], note);
    expect(rememberPlayNote(once, note)).toHaveLength(1);
    expect(rememberPlayNote(once, { ...note, id: 'speech:a:1', text: 'A different answer.' })).toHaveLength(2);
  });
  it('keeps bounded, player-side impressions separate from world history', () => {
    expect(playRapportKey(15)).not.toBe(playNotebookKey(15));
    expect(playRapportKey(15)).not.toBe(playRapportKey(16));
    const rapport = rememberPlayRapport({}, 'resident:a', 'life:orchard', 'measured');
    expect(rapport['resident:a']).toEqual({ openness: 0.05, topics: { 'life:orchard': 0.08 } });
    const guarded = rememberPlayRapport(rapport, 'resident:a', 'life:orchard', 'guarded')['resident:a']!;
    expect(guarded.openness).toBeCloseTo(-0.05);
    expect(guarded.topics['life:orchard']).toBeCloseTo(-0.07);
    expect(parsePlayRapport(JSON.stringify({ a: { openness: 4, topics: { x: -3, bad: 'no' } } }))).toEqual({
      a: { openness: 1, topics: { x: -1 } },
    });
    expect(parsePlayRapport('not-json')).toEqual({});
  });
  it('creates a bounded follow-up only to living participants in a cited encounter', () => {
    const world = {
      people: [
        { id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' },
        { id: 'd', name: 'D' }, { id: 'e', name: 'E' }, { id: 'gone', name: 'Gone', diedAt: 19 },
      ],
      episodes: [
        ...['b', 'c', 'd', 'e', 'gone'].map((listener, i) => ({
          id: `contact:${i}`, tick: i + 1, actor: 'a', listener, referent: 'work', gameId: 'work',
          parentIds: [], form: [], received: [], success: true, effort: 1, response: 'coordinate', outcome: 1,
        })),
        { id: 'uncited', tick: 8, actor: 'a', listener: 'e', referent: 'work', gameId: 'work', parentIds: [], form: [], received: [], success: true, effort: 1, response: 'coordinate', outcome: 1 },
        { id: 'other-side', tick: 9, actor: 'c', listener: 'd', referent: 'work', gameId: 'work', parentIds: [], form: [], received: [], success: true, effort: 1, response: 'coordinate', outcome: 1 },
      ],
    } as unknown as NativeCivilization;
    const leads = leadsFromNote(world, { ...note, sourceIds: ['contact:0', 'contact:1', 'contact:4', 'contact:2', 'contact:3', 'uncited', 'other-side'] });

    expect(leads.map(lead => [lead.targetId, lead.eventId])).toEqual([
      ['b', 'contact:0'], ['c', 'contact:1'], ['d', 'contact:2'],
    ]);
  });
  it('does not turn objects or unsupported claims into person-to-person leads', () => {
    const world = { people: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], episodes: [] } as unknown as NativeCivilization;

    expect(leadsFromNote(world, { ...note, kind: 'object' })).toEqual([]);
    expect(leadsFromNote(world, { ...note, sourceIds: ['contact:1'] })).toEqual([]);
  });
  it('object inspection retains its recorded maker, problem and tick', () => {
    const world = { ticks: 20, lite: true, people: [{ id: 'maker', name: 'Maker', home: 'home' }], records: [],
      works: { artifacts: [{ id: 'artifact:1', maker: 'maker', holder: 'maker', tick: 7, need: 'draw', material: 'clay', uses: 2, worn: 0 }] },
      shelters: { at: { home: { id: 'home', kind: 'cave', tx: 2, ty: 3, features: [], materials: [], by: ['maker'], since: 4 } } },
    } as unknown as NativeCivilization;
    const stands: Stand[] = [{ shelter: world.shelters!.at['home']!, features: [], tick: 20 }];
    const observed = observeScene(world, stands, 'artifact:1');
    expect(observed?.text).toContain('Maker made this of clay');
    expect(observed?.text).toContain('water lay far or fouled');
    expect(observed?.tick).toBe(7);
    expect(observeScene(world, stands, 'unseen-omniscient-entry')).toBeNull();
  });
  it('the light walking copy retains real organism phenotypes but not the cultural archive', () => {
    const world = { people: [], descent: { seed: 3, pav: { solvent: 'water' }, radiation: { nodes: [{ id: 'living:1' }] }, origin: { ancestor: { core: {} } }, tools: [{ id: 'tool:1' }], lexicon: { entries: ['large archive'] } } } as unknown as NativeCivilization;
    const light = playWorld(world);
    expect(light.lite).toBe(true);
    expect(light.descent.radiation).toBe(world.descent.radiation);
    expect(light.descent.origin).toBe(world.descent.origin);
    expect(light.descent.tools).toBe(world.descent.tools);
    expect((light.descent as unknown as Record<string, unknown>)['lexicon']).toBeUndefined();
  });
});
