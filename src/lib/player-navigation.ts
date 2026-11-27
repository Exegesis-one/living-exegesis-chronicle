import { ISO, passageBetween, type IsoTile } from './isometric-scene';

export interface WorldPoint { x: number; y: number }
/** Transient human navigation, deliberately separate from resident inspection
 * and saved world history. A parent ref keeps it when the world tab unmounts. */
export interface ExplorationState { seed: number; id: string; name: string; gx: number; gz: number; route: WorldPoint[] }
export interface ExplorationRef { current: ExplorationState | null }
export interface MoveResult { point: WorldPoint; moving: boolean; passage: 'level' | 'ramp' | 'steps' | 'climb' }

const length = (x: number, y: number) => Math.hypot(x, y);
const keyOf = (i: number, j: number) => `${i}:${j}`;

/** Screen-relative directions on the fixed isometric projection. */
export function keyboardDirection(keys: ReadonlySet<string>): WorldPoint {
  const has = (...names: string[]) => names.some(k => keys.has(k));
  let x = 0, y = 0;
  if (has('w', 'arrowup')) { x -= 1; y -= 1; }
  if (has('s', 'arrowdown')) { x += 1; y += 1; }
  if (has('a', 'arrowleft')) { x -= 1; y += 1; }
  if (has('d', 'arrowright')) { x += 1; y -= 1; }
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
    if (Number.isFinite(q.water)) continue;
    const d = (q.gx + ISO.stride / 2 - point.x) ** 2 + (q.gz + ISO.stride / 2 - point.y) ** 2;
    if (d < score) { best = q; score = d; }
  }
  return best;
}

/** Bounded A* over the real displayed ground. People may use ramps, steps and
 * climb cliff faces; water remains impassable. The path is presentation-local
 * navigation and never writes a journey, building or other historical record. */
export function walkingRoute(tiles: readonly IsoTile[], start: WorldPoint, end: WorldPoint): WorldPoint[] {
  const grid = new Map(tiles.map(q => [keyOf(q.i, q.j), q]));
  const a = nearestDry(tiles, start), b = nearestDry(tiles, end);
  if (!a || !b) return [];
  if (a === b) return Number.isFinite(a.water) ? [] : [{ x: Math.max(a.gx, Math.min(a.gx + ISO.stride, end.x)), y: Math.max(a.gz, Math.min(a.gz + ISO.stride, end.y)) }];
  const open = new Set<string>([keyOf(a.i, a.j)]), came = new Map<string, string>();
  const g = new Map<string, number>([[keyOf(a.i, a.j), 0]]), f = new Map<string, number>();
  const heuristic = (q: IsoTile) => Math.abs(q.i - b.i) + Math.abs(q.j - b.j);
  f.set(keyOf(a.i, a.j), heuristic(a));
  const cost = (way: ReturnType<typeof passageBetween>) => way === 'level' ? 1 : way === 'ramp' ? 1.15 : way === 'steps' ? 1.8 : 3;
  while (open.size) {
    let current: IsoTile | undefined, best = Infinity;
    for (const id of open) {
      const q = grid.get(id), score = f.get(id) ?? Infinity;
      if (q && score < best) { current = q; best = score; }
    }
    if (!current) break;
    const id = keyOf(current.i, current.j);
    if (current === b) {
      const cells = [current];
      let cursor = id;
      while (came.has(cursor)) {
        cursor = came.get(cursor)!;
        const q = grid.get(cursor); if (!q) break;
        cells.push(q);
      }
      cells.reverse();
      const points = cells.slice(1).map(q => ({ x: q.gx + ISO.stride / 2, y: q.gz + ISO.stride / 2 }));
      if (points.length) points[points.length - 1] = {
        x: Math.max(b.gx, Math.min(b.gx + ISO.stride, end.x)),
        y: Math.max(b.gz, Math.min(b.gz + ISO.stride, end.y)),
      };
      return points;
    }
    open.delete(id);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const next = grid.get(keyOf(current.i + di, current.j + dj));
      if (!next || Number.isFinite(next.water)) continue;
      const nid = keyOf(next.i, next.j), tentative = (g.get(id) ?? Infinity) + cost(passageBetween(current, next));
      if (tentative >= (g.get(nid) ?? Infinity)) continue;
      came.set(nid, id); g.set(nid, tentative); f.set(nid, tentative + heuristic(next)); open.add(nid);
    }
  }
  return [];
}

/** Convert a pointer on a tile's visible top into its exact local ground point. */
export function groundAtPoint(tiles: readonly IsoTile[], x: number, y: number, land = 1): WorldPoint | undefined {
  for (let k = tiles.length - 1; k >= 0; k--) {
    const q = tiles[k]; if (!q) continue;
    const z = Math.max(q.z, Number.isFinite(q.water) ? q.water : -Infinity) * land;
    const cx = (q.i - q.j) * ISO.width / 2, cy = (q.i + q.j + 1) * ISO.height / 2 - z;
    if (Math.abs(x - cx) / (ISO.width / 2) + Math.abs(y - cy) / (ISO.height / 2) > 1) continue;
    const sx = x / (ISO.width / 2), sy = (y + z) / (ISO.height / 2);
    return { x: ((sx + sy) / 2) * ISO.stride, y: ((sy - sx) / 2) * ISO.stride };
  }
  return undefined;
}
