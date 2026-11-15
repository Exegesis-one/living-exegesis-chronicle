import { bodyBubbles, bodyParts, type PartKind } from './body-parts';
import type { EcologicalNode } from './descent-types';
import { fibonacciSeeds, voronoi, type Pt } from './unified-substrate';
import { SYSTEM_OF, type StructuralSystem } from './cellular-patterns';

/** A body as an edge-sharing planar tiling: seeds inside each part, a ring of void seeds around the silhouette; only part faces are kept. Visual only. */
export interface SpecimenTile { poly: Pt[]; part: string; kind: PartKind; system: StructuralSystem; inner: boolean }
const cache = new WeakMap<EcologicalNode, Map<string, { tiles: SpecimenTile[]; box: [number, number, number, number] }>>();
export function specimenTiles(node: EcologicalNode, nodes: readonly EcologicalNode[], upright = false, budget = 90) {
  const key = `${upright}:${budget}`, slot = cache.get(node) ?? new Map<string, { tiles: SpecimenTile[]; box: [number, number, number, number] }>(); cache.set(node, slot); const hit = slot.get(key); if (hit) return hit;
  const parts = bodyParts(node, new Map(nodes.map(n => [n.id, n]))), bubbles = bodyBubbles(node, parts, upright), outer = bubbles.filter(b => !b.inner);
  const area = outer.reduce((a, b) => a + b.r * b.r, 0) || 1, seeds: Pt[] = [], owner: (number | -1)[] = [];
  outer.forEach((b, i) => { const n = Math.max(1, Math.min(14, Math.round(budget * b.r * b.r / area))); for (const p of fibonacciSeeds(n, b.r * 0.8 / Math.sqrt(n), 0.25, `${node.id}:${i}`, 0.3)) { seeds.push({ x: b.x + p.x, y: b.y + p.y }); owner.push(i); } });
  // Void ring: points just outside every bubble that no other bubble covers.
  outer.forEach(b => { const k = Math.max(6, Math.round(b.r * 1.2)); for (let j = 0; j < k; j++) { const a = j * 2 * Math.PI / k, p = { x: b.x + Math.cos(a) * b.r * 1.25, y: b.y + Math.sin(a) * b.r * 1.25 };
    if (!outer.some(o => Math.hypot(p.x - o.x, p.y - o.y) < o.r * 1.05)) { seeds.push(p); owner.push(-1); } } });
  const xs = seeds.map(s => s.x), ys = seeds.map(s => s.y), x0 = Math.min(...xs) - 4, x1 = Math.max(...xs) + 4, y0 = Math.min(...ys) - 4, y1 = Math.max(...ys) + 4;
  const faces = voronoi(seeds, [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]);
  const tiles: SpecimenTile[] = [];
  faces.forEach((poly, i) => { const o = owner[i]; if (o === undefined || o < 0 || poly.length < 3) return; const b = outer[o]!; tiles.push({ poly, part: b.part, kind: b.kind as PartKind, system: SYSTEM_OF[b.kind as PartKind] ?? 'support', inner: false }); });
  // Eyes/mouths become small polygonal inlays, never circles.
  for (const b of bubbles.filter(b => b.inner)) tiles.push({ poly: Array.from({ length: 6 }, (_, j) => ({ x: b.x + Math.cos(j * Math.PI / 3) * b.r, y: b.y + Math.sin(j * Math.PI / 3) * b.r })), part: b.part, kind: b.kind as PartKind, system: SYSTEM_OF[b.kind as PartKind] ?? 'growth', inner: true });
  const out = { tiles, box: [x0, y0, x1 - x0, y1 - y0] as [number, number, number, number] }; slot.set(key, out); return out;
}
