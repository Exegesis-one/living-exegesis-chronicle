import { describe, it, expect } from 'vitest';
import { globCascade } from '../lib/glob-cascade';
import { planetaryAffordanceOf } from '../lib/planetary-affordance';
import { deriveLECA } from '../lib/leca';
import { radiateClades } from '../lib/trophic-fork';

const origin = (s: number) => { const c = globCascade(s, planetaryAffordanceOf({ worldSeed: s } as never, true)); return { c, o: deriveLECA(c) }; };
describe('first cells as genes', () => {
  it('gives LUCA a gene set within its error-threshold limit, deterministically', () => {
    for (const s of [1, 2, 3, 5, 9, 14]) {
      const { o } = origin(s), again = origin(s).o;
      if (!o.cells) continue;
      expect(o.cells.luca.length).toBeLessThanOrEqual(o.cells.limit);
      expect(o.cells.luca.length).toBeGreaterThan(10);
      expect(o.cells).toEqual(again.cells);
    }
  });
  it('a poorly copying world holds fewer genes than a faithful one', () => {
    const lo = origin(1).o.cells, hi = origin(3).o.cells; // fidelity 0.75 vs 0.98
    expect(lo && hi && lo.limit < hi.limit).toBe(true);
  });
  it('LECA is host plus organelle, every gene came from LUCA, and events tell how', () => {
    const { o } = origin(3); const k = o.cells!;
    expect(o.ancestor!.genes!.length).toBe(k.host.length + k.organelle.length);
    expect(k.events[0]!.kind).toBe('enclose'); expect(k.events.some(e => e.kind === 'engulf')).toBe(true);
    for (const g of [...k.host, ...k.organelle]) expect(k.luca.some(l => l.id === g.id || g.origin.includes(l.id) || g.origin.startsWith('dup:'))).toBe(true);
    expect(k.organelle.some(g => g.fn === 'harvest') || k.host.some(g => g.fn === 'harvest')).toBe(true);
  });
  it('the radiation starts from the LECA genes, and traits still equal the cell traits', () => {
    const { c, o } = origin(3), r = radiateClades(o.ancestor!, c, 20, 40), root = r.nodes[0]!;
    expect(root.genome!.length).toBeGreaterThan(10);
    expect(root.genome!.filter(g => g.family === 'harvest').reduce((a, g) => a + g.w, 0)).toBeCloseTo(o.ancestor!.metabolism.harvest, 6);
  });
});

import { sceneAt, sceneLength } from '../lib/first-cell-scene';
describe('first-cell scene is the model replayed', () => {
  it('ends with exactly the model\'s host and organelle gene counts', () => {
    for (const s of [1, 2, 3, 5, 9, 14, 20, 21, 22]) {
      if (!origin(s).o.cells) continue;
      const k = origin(s).o.cells!, end = sceneAt(k, sceneLength(k) + 1);
      expect(end.done).toBe(true); expect(end.heading).toBe('LECA');
      expect(end.counts.host).toBe(k.host.length);
      expect(end.counts.organelle).toBe(k.organelle.length);
    }
  });
  it('starts as LUCA with only the enclosed cell', () => {
    const k = origin(3).o.cells!, a = sceneAt(k, 0.1);
    expect(a.heading).toBe('LUCA'); expect(a.cells.length).toBe(1);
  });
});
