import type { Terrain } from './world-canvas';
import type { Rock, Strata } from './geo-strata';
import { hash } from './library';

/**
 * The ground drawn as heaps of bubbles, the way small stones make a mound. This is illustration only: how high a place stands is
 * decided by geology.ts (plates, ranges, rifts) and strata.ts (what was laid and what weathered away). A cell's heap is as tall as its
 * strata, each course of bubbles takes the colour of the layer at that height, and the heap narrows upward. Sea cells are low heaps of
 * liquid bubbles. Deterministic.
 */
export interface MoundBubble { x: number; y: number; z: number; r: number; kind: Rock | 'water'; cell: number }
export const MOUND_COURSES = 8;
export function moundBubbles(view: Terrain, s: Strata, T: number, seed: number): MoundBubble[] {
  const out: MoundBubble[] = [];
  for (const c of view.cells) {
    const col = (s.columns[c.id] ?? []).filter(l => l.at <= T), total = col.reduce((a, l) => a + l.thick, 0) || 0.2;
    const courses = c.sea ? 1 + (total > 1.2 ? 1 : 0) : Math.max(1, Math.min(MOUND_COURSES, Math.round(total * 3.2))), rb = c.r * 0.3;
    for (let j = 0; j < courses; j++) {
      const spread = Math.pow(1 - j / (courses + 0.5), 0.8), n = Math.max(1, Math.round(spread * spread * 5)), at = (j + 0.5) / courses * total;
      let acc = 0, kind: Rock | 'water' = c.sea ? 'water' : 'basement';
      if (!c.sea) for (const l of col) { acc += l.thick; kind = l.kind; if (acc >= at) break; }
      for (let k = 0; k < n; k++) {
        const h = hash(`${seed}:mound:${c.id}:${j}:${k}`), ang = (h % 6283) / 1000, d = (((h >>> 8) % 1000) / 1000) * spread * c.r * 0.85, r = rb * (0.55 + ((h >>> 18) % 100) / 100 * 0.9);
        out.push({ x: c.x + Math.cos(ang) * d, y: c.y + Math.sin(ang) * d, z: j * rb * 0.85 + r, r, kind, cell: c.id });
      }
    }
  }
  return out.sort((a, b) => (a.x + a.y) - (b.x + b.y) || a.z - b.z);
}
