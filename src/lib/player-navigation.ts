import { ISO, VIEW, passageBetween, type IsoTile, BLOCKS, BLOCK } from './isometric-scene';

export interface WorldPoint { x: number; y: number }
/** Transient human navigation, deliberately separate from resident inspection
 * and saved world history. A parent ref keeps it when the world tab unmounts. */
export interface ExplorationState { seed: number; id: string; name: string; gx: number; gz: number; route: WorldPoint[] }
export interface ExplorationRef { current: ExplorationState | null }
export interface MoveResult { point: WorldPoint; moving: boolean; passage: 'level' | 'ramp' | 'steps' | 'climb' }

const length = (x: number, y: number) => Math.hypot(x, y);

/** Screen-relative directions: the ground view is the 3/4 oblique one (x runs right, y runs down the screen), so up is up and right is right. */
/** `iso`: in the block view the keys are screen directions (W is up the screen, which is toward the back corner of the ground), not ground axes. */
export function keyboardDirection(keys: ReadonlySet<string>, iso = false): WorldPoint {
  const has = (...names: string[]) => names.some(k => keys.has(k));
  let x = 0, y = 0;
  if (has('w', 'arrowup')) y -= 1;
  if (has('s', 'arrowdown')) y += 1;
  if (has('a', 'arrowleft')) x -= 1;
  if (has('d', 'arrowright')) x += 1;
  if (iso) { const gx = x / 2 + y, gy = y - x / 2; x = gx; y = gy; }
  const n = length(x, y) || 1;
  return { x: x / n, y: y / n };
}

/** Small collision-checked substeps keep feet on supplied ground. Trying each
 * axis separately lets a traveller slide along a bank instead of sticking. */
export function moveOnGround(start: WorldPoint, direction: WorldPoint, distance: number,
  allowed: (x: number, y: number) => MoveResult['passage'] | null): MoveResult {
  const n = length(direction.x, direction.y);
  if (!n || !distance) return { point: start, moving: false, passage: 'level' };
  const dx = direction.x / n, dy = direction.y / n;
  let point = start, moving = false, passage: MoveResult['passage'] = 'level';
  const steps = Math.max(1, Math.ceil(distance / .3));
  for (let k = 0; k < steps; k++) {
    const amount = distance / steps;
    const both = { x: point.x + dx * amount, y: point.y + dy * amount };
    const way = allowed(both.x, both.y);
    if (way) { point = both; passage = way; moving = true; continue; }
    const alongX = { x: both.x, y: point.y }, alongY = { x: point.x, y: both.y };
    const wx = allowed(alongX.x, alongX.y), wy = allowed(alongY.x, alongY.y);
    if (wx) { point = alongX; passage = wx; moving = true; }
    else if (wy) { point = alongY; passage = wy; moving = true; }
    else break;
  }
  return { point, moving, passage };
}

export function nearestDry(tiles: readonly IsoTile[], point: WorldPoint): IsoTile | undefined {
  let best: IsoTile | undefined, score = Infinity;
  for (const q of tiles) {
    if (walkBlocked(q)) continue;
    const d = (q.gx + ISO.stride / 2 - point.x) ** 2 + (q.gz + ISO.stride / 2 - point.y) ** 2;
    if (d < score) { best = q; score = d; }
  }
  return best;
}

/** Bounded A* over the real displayed ground. People may use ramps, steps and
 * climb cliff faces; water remains impassable. The path is presentation-local
 * navigation and never writes a journey, building or other historical record. */
/** Water the walker cannot cross: the sea and lakes. A stream or river channel is waded (slowly, by the route's cost). */
export const walkBlocked = (q: { water: number; river: boolean }) => Number.isFinite(q.water) && !q.river;
const gridOf = new WeakMap<readonly IsoTile[], Map<number, IsoTile>>();
const numKey = (i: number, j: number) => (i + 32768) * 65536 + (j + 32768);
export function walkingRoute(tiles: readonly IsoTile[], start: WorldPoint, end: WorldPoint): WorldPoint[] {
  let grid = gridOf.get(tiles); if (!grid) { grid = new Map(tiles.map(q => [numKey(q.i, q.j), q])); gridOf.set(tiles, grid); }
  const a = nearestDry(tiles, start), b = nearestDry(tiles, end);
  if (!a || !b) return [];
  if (a === b) return walkBlocked(a) ? [] : [{ x: Math.max(a.gx, Math.min(a.gx + ISO.stride, end.x)), y: Math.max(a.gz, Math.min(a.gz + ISO.stride, end.y)) }];
  // A* with a binary heap (a scene holds some 28,000 tiles; scanning the open set each step froze the page on rugged ground).
  const heap: [number, number][] = [], push = (f: number, id: number) => { heap.push([f, id]); let k = heap.length - 1; while (k > 0) { const up = (k - 1) >> 1; if (heap[up]![0] <= heap[k]![0]) break; [heap[up], heap[k]] = [heap[k]!, heap[up]!]; k = up; } };
  const pop = () => { const top = heap[0]!, last = heap.pop()!; if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l]![0] < heap[m]![0]) m = l; if (r < heap.length && heap[r]![0] < heap[m]![0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k]!, heap[m]!]; k = m; } } return top; };
  const g = new Map<number, number>(), came = new Map<number, number>(), heuristic = (q: IsoTile) => Math.abs(q.i - b.i) + Math.abs(q.j - b.j);
  const cost = (way: ReturnType<typeof passageBetween>) => way === 'level' ? 1 : way === 'ramp' ? 1.15 : way === 'steps' ? 1.8 : 3;
  const aId = numKey(a.i, a.j), bId = numKey(b.i, b.j); g.set(aId, 0); push(heuristic(a), aId);
  while (heap.length) {
    const [fc, id] = pop(), current = grid.get(id); if (!current) continue;
    if (fc > (g.get(id) ?? Infinity) + heuristic(current) + 1e-9) continue; // a stale entry
    if (id === bId) {
      const cells = [current]; let cursor = id;
      while (came.has(cursor)) { cursor = came.get(cursor)!; const q = grid.get(cursor); if (!q) break; cells.push(q); }
      cells.reverse();
      const points = cells.slice(1).map(q => ({ x: q.gx + ISO.stride / 2, y: q.gz + ISO.stride / 2 }));
      if (points.length) points[points.length - 1] = { x: Math.max(b.gx, Math.min(b.gx + ISO.stride, end.x)), y: Math.max(b.gz, Math.min(b.gz + ISO.stride, end.y)) };
      return points;
    }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const next = grid.get(numKey(current.i + di, current.j + dj));
      if (!next || walkBlocked(next)) continue;
      const nid = numKey(next.i, next.j), tentative = (g.get(id) ?? Infinity) + cost(passageBetween(current, next)) + (Number.isFinite(next.water) ? 3 : 0);
      if (tentative >= (g.get(nid) ?? Infinity)) continue;
      came.set(nid, id); g.set(nid, tentative); push(tentative + heuristic(next), nid);
    }
  }
  return [];
}

/** Convert a pointer on a tile's visible top into its exact local ground point. */
export function groundAtPoint(tiles: readonly IsoTile[], x: number, y: number, land = 1): WorldPoint | undefined {
  if (BLOCKS.on) {
    // The nearest block whose diamond top holds the point (the larger i + j, the nearer the viewer).
    let best: WorldPoint | undefined, depth = -Infinity;
    for (const q of tiles) {
      if (q.i + q.j <= depth) continue;
      const z = Math.max(q.z, Number.isFinite(q.water) ? q.water : -Infinity) * land, dx = x - (q.i - q.j) * BLOCK.hw, dy = y - ((q.i + q.j + 1) * BLOCK.hh - z * BLOCK.lift - BLOCK.hh);
      const a = (dx + 2 * dy) / 2, b = (2 * dy - dx) / 2; if (a < 0 || b < 0 || a >= BLOCK.hw || b >= BLOCK.hw) continue;
      best = { x: (q.i + a / BLOCK.hw) * ISO.stride, y: (q.j + b / BLOCK.hw) * ISO.stride }; depth = q.i + q.j;
    }
    return best;
  }
  for (let k = tiles.length - 1; k >= 0; k--) {
    const q = tiles[k]; if (!q) continue;
    const z = Math.max(q.z, Number.isFinite(q.water) ? q.water : -Infinity) * land;
    const top = q.j * VIEW.depth - z * VIEW.lift;
    if (x < q.i * VIEW.tile || x >= (q.i + 1) * VIEW.tile || y < top || y >= top + VIEW.depth) continue;
    return { x: x / VIEW.tile * ISO.stride, y: (y - top) / VIEW.depth * ISO.stride + q.j * ISO.stride };
  }
  return undefined;
}
