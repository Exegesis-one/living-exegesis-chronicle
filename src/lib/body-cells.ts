import { chunkKey, type BodyBubble, type Part } from './body-parts';
import { hash } from './library';

/**
 * A body as the cells it grew from. Each body part (body-parts.ts) is a region; it is filled with many small cells (bubbles) and the body is
 * developed from one: every cell has a parent it budded from, and the cells appear in the order the lineage acquired its parts. Ancestral
 * parts form first and the parts that are new in this lineage form last, so the growing body retraces its own descent. Cells of a part
 * carry the part's id. Deterministic. Visual only; the ledger is what accounts for the parts.
 * A part is a CHUNK (body-parts.ts): its cells are patterned from the chunk's own key, the same wherever the chunk is inherited, so a descendant
 * copies the chunk whole (all its cells bud together from where it attaches) and only a chunk new in this lineage is grown cell by cell.
 * Engine posits (stated): cell size is one of a few levels, the smallest that keeps a body within about `budget` cells; each cell takes `WINDOW`
 * of the growth to bud out and swell, a copied chunk `COPY` of it; copied chunks take the first `COPY_SHARE` of the growth, new ones the rest.
 */
export interface BodyCell { x: number; y: number; r: number; part: string; kind: BodyBubble['kind']; fill: string; stroke: string; inner?: boolean; /** 0..1 when it buds. */ born: number; /** Where its parent was when it budded. */ px: number; py: number; order: number; /** Time it takes this cell to bud out. */ win: number; /** Copied with its chunk, not grown cell by cell. */ copied: boolean }
export const WINDOW = 0.14, COPY = 0.05, COPY_SHARE = 0.4, LEVELS = [1, 1.4, 2, 2.8, 4];
const GOLD = 2.39996;

export function growCells(bubbles: readonly BodyBubble[], parts: readonly Part[], budget = 110): BodyCell[] {
  if (!bubbles.length) return [];
  const rank = new Map(parts.map((p, i) => [p.id, { gen: p.originGeneration, i, key: chunkKey(p), copied: p.inherited || !!p.copyOf }])), area = bubbles.filter(b => !b.inner).reduce((a, b) => a + Math.PI * b.r * b.r, 0);
  const need = Math.sqrt((area * 0.8) / (Math.max(1, budget) * Math.PI)), rc = LEVELS.find(l => l >= need) ?? need;
  const raw: Omit<BodyCell, 'born' | 'px' | 'py' | 'order' | 'win' | 'copied'>[] = [], seen = new Map<string, number>();
  for (const b of bubbles) {
    const key = rank.get(b.part)?.key ?? b.part, bi = seen.get(b.part) ?? 0; seen.set(b.part, bi + 1);
    if (b.inner || b.r <= rc * 1.35) { raw.push({ x: b.x, y: b.y, r: b.r, part: b.part, kind: b.kind, fill: b.fill, stroke: b.stroke, ...(b.inner ? { inner: true } : {}) }); continue; }
    const n = Math.max(2, Math.round((b.r * b.r * 0.8) / (rc * rc)));
    for (let i = 0; i < n; i++) {
      const h = hash(`${key}:${bi}:${i}`), rad = (b.r - rc * 0.8) * Math.sqrt((i + 0.5) / n), a = i * GOLD + ((h % 100) / 100 - 0.5) * 0.4;
      raw.push({ x: b.x + Math.cos(a) * rad, y: b.y + Math.sin(a) * rad, r: rc * (0.75 + ((h >>> 8) % 100) / 200), part: b.part, kind: b.kind, fill: b.fill, stroke: b.stroke });
    }
  }
  // Development: parts in the order they entered the lineage; within a part, outward from the body so far.
  const parted = new Map<string, typeof raw>(); for (const c of raw) (parted.get(c.part) ?? parted.set(c.part, []).get(c.part)!).push(c);
  const order = [...parted.keys()].sort((a, b) => (rank.get(a)?.gen ?? 0) - (rank.get(b)?.gen ?? 0) || (rank.get(a)?.i ?? 0) - (rank.get(b)?.i ?? 0));
  const grown: BodyCell[] = [], total = raw.length, copiedN = raw.filter(c => rank.get(c.part)?.copied).length, newN = total - copiedN;
  let ci = 0, ni = 0;
  for (const id of order) {
    const left = [...parted.get(id)!], copied = rank.get(id)?.copied ?? false;
    // Where the chunk attaches: the grown cell nearest its own centre.
    const cx = left.reduce((a, c) => a + c.x, 0) / left.length, cy = left.reduce((a, c) => a + c.y, 0) / left.length;
    let att: BodyCell | undefined, ad = Infinity; for (const g of grown) { const e = Math.hypot(cx - g.x, cy - g.y); if (e < ad) { ad = e; att = g; } }
    if (copied) {
      const t0 = copiedN > 0 ? (ci / copiedN) * COPY_SHARE : 0; ci += left.length;
      let from = att; for (const c of left.sort((p, q) => Math.hypot(p.x - cx, p.y - cy) - Math.hypot(q.x - cx, q.y - cy))) { const cell: BodyCell = { ...c, born: Math.min(COPY_SHARE, t0), px: from?.x ?? c.x, py: from?.y ?? c.y, order: grown.length, win: COPY, copied: true }; grown.push(cell); from ??= cell; }
      continue;
    }
    while (left.length) {
      let bi = 0, bd = Infinity, bp: BodyCell | undefined;
      for (let i = 0; i < left.length; i++) { const c = left[i]!; let d = Infinity, p: BodyCell | undefined; for (const g of grown) { const e = Math.hypot(c.x - g.x, c.y - g.y); if (e < d) { d = e; p = g; } } if (!grown.length) d = Math.hypot(c.x, c.y - 40); if (d < bd) { bd = d; bi = i; bp = p; } }
      const c = left.splice(bi, 1)[0]!, k = ni++;
      grown.push({ ...c, born: COPY_SHARE * (copiedN ? 1 : 0) + (newN > 1 ? (k / (newN - 1)) * (1 - COPY_SHARE * (copiedN ? 1 : 0) - WINDOW) : 0), px: bp?.x ?? c.x, py: bp?.y ?? c.y, order: grown.length, win: WINDOW, copied: false });
    }
  }
  return grown;
}

/** The cells at a point t (0..1) of the growth: each budded cell moves from its parent to its place and swells to its size. */
export function cellsAt(cells: readonly BodyCell[], t: number): { x: number; y: number; r: number; cell: BodyCell }[] {
  const out: { x: number; y: number; r: number; cell: BodyCell }[] = [];
  for (const c of cells) { const u = Math.min(1, Math.max(0, (t - c.born) / c.win)); if (u <= 0) continue; const e = u * u * (3 - 2 * u); out.push({ x: c.px + (c.x - c.px) * e, y: c.py + (c.y - c.py) * e, r: c.r * e, cell: c }); }
  return out;
}
