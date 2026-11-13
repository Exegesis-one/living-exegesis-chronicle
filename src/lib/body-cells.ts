import type { BodyBubble, Part } from './body-parts';
import { hash } from './library';

/**
 * A body as the cells it grew from. Each body part (body-parts.ts) is a region; it is filled with many small cells (bubbles) and the body is
 * developed from one: every cell has a parent it budded from, and the cells appear in the order the lineage acquired its parts. Ancestral
 * parts form first and the parts that are new in this lineage form last, so the growing body retraces its own descent. Cells of a part
 * carry the part's id. Deterministic. Visual only; the ledger is what accounts for the parts.
 * Engine posits (stated): a body is filled to about `budget` cells; each cell takes `WINDOW` of the growth to bud out and swell.
 */
export interface BodyCell { x: number; y: number; r: number; part: string; kind: BodyBubble['kind']; fill: string; stroke: string; inner?: boolean; /** 0..1 when it buds. */ born: number; /** Where its parent was when it budded. */ px: number; py: number; order: number }
export const WINDOW = 0.14;
const GOLD = 2.39996;

export function growCells(bubbles: readonly BodyBubble[], parts: readonly Part[], budget = 110): BodyCell[] {
  if (!bubbles.length) return [];
  const rank = new Map(parts.map((p, i) => [p.id, { gen: p.originGeneration, i }])), area = bubbles.filter(b => !b.inner).reduce((a, b) => a + Math.PI * b.r * b.r, 0);
  const rc = Math.max(0.9, Math.sqrt((area * 0.8) / (Math.max(1, budget) * Math.PI)));
  const raw: Omit<BodyCell, 'born' | 'px' | 'py' | 'order'>[] = [];
  for (const b of bubbles) {
    if (b.inner || b.r <= rc * 1.35) { raw.push({ x: b.x, y: b.y, r: b.r, part: b.part, kind: b.kind, fill: b.fill, stroke: b.stroke, ...(b.inner ? { inner: true } : {}) }); continue; }
    const n = Math.max(2, Math.round((b.r * b.r * 0.8) / (rc * rc)));
    for (let i = 0; i < n; i++) {
      const h = hash(`${b.part}:${b.x.toFixed(1)}:${b.y.toFixed(1)}:${i}`), rad = (b.r - rc * 0.8) * Math.sqrt((i + 0.5) / n), a = i * GOLD + ((h % 100) / 100 - 0.5) * 0.4;
      raw.push({ x: b.x + Math.cos(a) * rad, y: b.y + Math.sin(a) * rad, r: rc * (0.75 + ((h >>> 8) % 100) / 200), part: b.part, kind: b.kind, fill: b.fill, stroke: b.stroke });
    }
  }
  // Development: parts in the order they entered the lineage; within a part, outward from the body so far.
  const parted = new Map<string, typeof raw>(); for (const c of raw) (parted.get(c.part) ?? parted.set(c.part, []).get(c.part)!).push(c);
  const order = [...parted.keys()].sort((a, b) => (rank.get(a)?.gen ?? 0) - (rank.get(b)?.gen ?? 0) || (rank.get(a)?.i ?? 0) - (rank.get(b)?.i ?? 0));
  const grown: BodyCell[] = [], total = raw.length;
  for (const id of order) {
    const left = [...parted.get(id)!];
    while (left.length) {
      let bi = 0, bd = Infinity, bp: BodyCell | undefined;
      for (let i = 0; i < left.length; i++) { const c = left[i]!; let d = Infinity, p: BodyCell | undefined; for (const g of grown) { const e = Math.hypot(c.x - g.x, c.y - g.y); if (e < d) { d = e; p = g; } } if (!grown.length) d = Math.hypot(c.x, c.y - 40); if (d < bd) { bd = d; bi = i; bp = p; } }
      const c = left.splice(bi, 1)[0]!, k = grown.length;
      grown.push({ ...c, born: total > 1 ? (k / (total - 1)) * (1 - WINDOW) : 0, px: bp?.x ?? c.x, py: bp?.y ?? c.y, order: k });
    }
  }
  return grown;
}

/** The cells at a point t (0..1) of the growth: each budded cell moves from its parent to its place and swells to its size. */
export function cellsAt(cells: readonly BodyCell[], t: number): { x: number; y: number; r: number; cell: BodyCell }[] {
  const out: { x: number; y: number; r: number; cell: BodyCell }[] = [];
  for (const c of cells) { const u = Math.min(1, Math.max(0, (t - c.born) / WINDOW)); if (u <= 0) continue; const e = u * u * (3 - 2 * u); out.push({ x: c.px + (c.x - c.px) * e, y: c.py + (c.y - c.py) * e, r: c.r * e, cell: c }); }
  return out;
}
