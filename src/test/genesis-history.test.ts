import { describe, expect, it } from 'vitest';
import { genesisHistory, recordedGenesisFrames } from '@/lib/genesis-history';
import { composePrimitives } from '@/lib/genesis-primitives';
import { emptyAmnesiac } from '@/lib/amnesiac';

describe('causal genesis projection', () => {
  const state = { ...emptyAmnesiac(), worldSeed: 11 };
  it('replays the same seed deterministically without changing its book', () => {
    const before = JSON.stringify(state);
    expect(genesisHistory(state)).toEqual(genesisHistory(state));
    expect(JSON.stringify(state)).toBe(before);
  });
  it('retains every biological generation and every population parent', () => {
    const frames = genesisHistory(state).frames.filter(f => f.epoch === 'Biological inheritance');
    expect(frames).toHaveLength(300);
    expect(frames.map(f => f.id)).toEqual(Array.from({ length: 300 }, (_, i) => `bio:${i + 1}`));
    for (let i = 1; i < frames.length; i++) expect(frames[i]?.compositions[0]?.parentIds).toEqual([`bio:${i}`]);
  });
  it('never invents a biological-to-body or body-to-settlement ancestry edge', () => {
    const gaps = genesisHistory(state).frames.filter(f => f.gap);
    expect(gaps.map(f => f.id)).toEqual(['abiogenesis-gap', 'body-gap', 'settlement-gap']);
    expect(gaps.find(f => f.id === 'body-gap')?.compositions[0]?.parentIds).toEqual([]);
    expect(gaps.find(f => f.id === 'settlement-gap')?.compositions).toEqual([]);
  });
  it('complex entities reuse all nine functional parts with source identity', () => {
    const simple = composePrimitives('root', 'pattern', [], 0, 0.5);
    const complex = composePrimitives('child', 'form', ['root'], 8, 0.5, true);
    expect(simple.marks).toHaveLength(1);
    expect(new Set(complex.marks.map(m => m.kind)).size).toBe(9);
    expect(complex.marks.every(m => m.sourceId === 'child')).toBe(true);
    expect(complex.parentIds).toEqual(['root']);
  });
  it('attributes cultural usages to real nodes, contributors and parents', () => {
    const s = { ...state, world: { ticks: 4, infill: [], communities: [], events: [], knowledge: { version: 1 as const, lastTick: 4, scannedEvents: 0, nodes: [{
      id: 'word-a', familyId: 'word-a', domain: 'lexicon' as const, origin: { kind: 'work' as const, personId: 'worker', entryIndex: 0 }, originPersonId: 'worker', contributorId: 'worker', communityId: 'home', parentIds: ['word-root'], tick: 4, generation: 1, fidelity: 0.8, prestige: 0.2, salience: 0.3,
      payload: { referent: 'worked edge', phonemes: ['ta', 'ka'], drift: 0 },
    }] } } };
    const frame = recordedGenesisFrames(s).find(f => f.id === 'culture:word-a');
    expect(frame?.sourceIds).toEqual(['word-a', 'word-root', 'worker']);
    expect(frame?.compositions[0]?.parentIds).toEqual(['word-root']);
    expect(recordedGenesisFrames({ ...state, world: { ticks: 0, infill: [], communities: [], events: [] } })).toEqual([]);
  });
});