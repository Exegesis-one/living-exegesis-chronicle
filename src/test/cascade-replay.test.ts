import { describe, it, expect } from 'vitest';
import { globCascade } from '../lib/glob-cascade';
import { planetaryAffordanceOf } from '../lib/planetary-affordance';
import { replayOf, frameAt } from '../lib/cascade-replay';

const pavOf = (s: number) => planetaryAffordanceOf({ worldSeed: s } as never, true);
describe('cascade replay', () => {
  it('is deterministic and keeps one blob per cascade glob', () => {
    const c = globCascade(5, pavOf(5)), a = replayOf(c, 5), b = replayOf(c, 5);
    expect(a.rounds.map(r => r.length)).toEqual(c.rounds.map(r => r.length));
    expect(a.rounds[8]!.map(x => [x.x, x.y])).toEqual(b.rounds[8]!.map(x => [x.x, x.y]));
  });
  it('turns the final pieces into ground cells with real relative variation', () => {
    const c = globCascade(9, pavOf(9)), r = replayOf(c, 9), cells = r.final.blobs.slice(1);
    expect(cells.length).toBe(c.rounds[c.rounds.length - 1]!.length);
    expect(Math.max(...cells.map(x => x.density)) - Math.min(...cells.map(x => x.density))).toBeGreaterThan(0.1);
    expect(r.bioId).toBe(c.bioSeed.id);
  });
  it('spends longer on early rounds than on the crowded late ones', () => {
    const r = replayOf(globCascade(3, pavOf(3)), 3);
    expect(r.durations.length).toBe(8); expect(r.durations[0]!).toBeGreaterThan(r.durations[7]!);
  });
  it('plays through to the biology seed and finishes', () => {
    const r = replayOf(globCascade(3, pavOf(3)), 3);
    expect(frameAt(r, 0.1).done).toBe(false);
    const end = frameAt(r, r.durations.reduce((a, b) => a + b, 0) + 3);
    expect(end.done).toBe(true); expect(end.caption).toContain(r.bioId);
  });
});
