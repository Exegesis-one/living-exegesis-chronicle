import { describe, it, expect } from 'vitest';
import { tileMarks } from '@/lib/tile-history';
import type { NativeCivilization } from '@/lib/native-civilization';

const world = (artifacts: unknown[], features: string[] = []) => ({ ticks: 50, people: [{ id: 'a', name: 'Ula', home: 's1' }, { id: 'b', name: 'Ren' }],
  shelters: { tick: 0, at: { s1: { id: 's1', kind: 'cave', tx: 4, ty: 7, quality: .5, room: 1, opening: .5, features, materials: ['stone'], by: ['a'], since: 10 } } },
  works: { artifacts, places: [], seq: 0, best: {} } }) as unknown as NativeCivilization;
const art = (o: object) => ({ id: 'artifact:1', siteId: 'site:0', maker: 'a', tick: 20, need: 'draw', material: 'clay', traits: {}, uses: 0, worn: 0, holder: 'a', ...o });

describe('tile history', () => {
  it('places a water vessel at its maker\'s home with who, when and why', () => {
    const [m] = tileMarks(world([art({})]));
    expect(m).toMatchObject({ kind: 'jar', tx: 4, ty: 7, makers: ['a'], tick: 20 });
    expect(m!.text).toContain('Ula'); expect(m!.text).toContain('water');
  });
  it('never draws a piece made after the viewed tick, worn out, or with no home', () => {
    expect(tileMarks(world([art({ tick: 60 })]), 50)).toHaveLength(0);
    expect(tileMarks(world([art({ worn: 1 })]))).toHaveLength(0);
    expect(tileMarks(world([art({ maker: 'b', holder: 'b' })]))).toHaveLength(0);
  });
  it('credits a recorded hearth to the shelter\'s builders only', () => {
    const ms = tileMarks(world([], ['hearth']));
    expect(ms).toHaveLength(1); expect(ms[0]).toMatchObject({ kind: 'fire', makers: ['a'] });
    expect(tileMarks(world([], []))).toHaveLength(0);
  });
});
