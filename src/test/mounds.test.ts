import { describe, expect, it } from 'vitest';
import { moundBubbles } from '@/lib/mounds';
import type { Strata } from '@/lib/geo-strata';
import type { Terrain } from '@/lib/world-canvas';

const cell = (id: number, sea = false) => ({ id, x: id * 30, y: 0, r: 10, elev: 0.5, down: -1, acc: 1, sink: false, moist: 0.2, near: [], sea });
const view: Terrain = { cells: [cell(0), cell(1), cell(2, true)], edges: [], cx: 0, cy: 0, radius: 50 };
const strata: Strata = { columns: [[{ kind: 'basement', thick: 0.6, at: 0 }], [{ kind: 'basement', thick: 0.6, at: 0 }, { kind: 'carbonate', thick: 1.4, at: 0.5 }, { kind: 'ash', thick: 0.6, at: 0.9 }], [{ kind: 'basement', thick: 0.6, at: 0 }]],
  atmosphere: {} as any, vents: [], eroded: 0, deposited: 0 };

describe('bubble mounds', () => {
  it('a heap is as tall as its strata, a sea cell is a low heap of liquid', () => {
    const b = moundBubbles(view, strata, 1, 3), tall = (id: number) => Math.max(0, ...b.filter(x => x.cell === id).map(x => x.z));
    expect(tall(1)).toBeGreaterThan(tall(0)); expect(b.filter(x => x.cell === 2).every(x => x.kind === 'water')).toBe(true);
  });
  it('courses take the layer colours, bottom to top, and the heap narrows upward', () => {
    const b = moundBubbles(view, strata, 1, 3).filter(x => x.cell === 1).sort((p, q) => p.z - q.z);
    expect(b[0]?.kind).toBe('basement'); expect(b.at(-1)?.kind).toBe('ash');
    const spread = (zs: number[]) => Math.max(...b.filter(x => zs.includes(x.z)).map(x => Math.abs(x.x - 30)), 0);
    expect(spread([b.at(-1)!.z])).toBeLessThan(10);
  });
  it('layers not yet laid do not show, and the same seed gives the same heap', () => {
    const early = moundBubbles(view, strata, 0.2, 3).filter(x => x.cell === 1);
    expect(early.every(x => x.kind === 'basement')).toBe(true);
    expect(JSON.stringify(moundBubbles(view, strata, 1, 3))).toBe(JSON.stringify(moundBubbles(view, strata, 1, 3)));
  });
});
