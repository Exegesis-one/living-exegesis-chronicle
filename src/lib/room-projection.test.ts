import { describe, it, expect } from 'vitest';
import { homeOf, gaze } from './room-projection';

const b = (id: string, builderId: string) => ({ id, communityId: 'c', builderId, name: id, kind: 'shelter', description: '', citation: { text: '', cite: '', note: '' }, x: 0, y: 0, progress: 1, startedTick: 0, completedTick: 1, chapter: 1 });
const s: any = { characters: [], world: { buildings: [b('h1', 'mum'), b('h2', 'own')], communities: [], infill: [], ticks: 0 } };

describe('room projection', () => {
  it('a resident lives in the shelter they built before their parent’s', () => {
    expect(homeOf(s, { id: 'own', entries: [], kin: { parents: ['mum'] } } as any)?.id).toBe('h2');
  });
  it('otherwise a resident lives in a parent’s shelter', () => {
    expect(homeOf(s, { id: 'kid', entries: [], kin: { parents: ['mum'] } } as any)?.id).toBe('h1');
  });
  it('the Scholar’s gaze never speaks the native name of an object', () => {
    const item: any = { id: 'i', name: 'Dorken', kind: 'tool', description: 'Dorken: a spade fashioned from iron. A small notch distinguishes it.', owner: { kind: 'character', id: 'x' } };
    const text = gaze({ id: 'i', x: 0, y: 0, kind: 'item', item }, 'fen');
    expect(text).not.toMatch(/Dorken/);
    expect(text).toMatch(/notch/);
  });
});
