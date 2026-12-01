import { ISO, type IsoTile } from './isometric-scene';
import { walkingRoute, type WorldPoint } from './player-navigation';

/** Where a person goes to do the thing she keeps doing (her leading recent act, native-works.ts). Presentation only: read from the record, never written back. */
export type Errand = 'water' | 'wood' | 'game' | 'yard' | 'hearth';
const ERRANDS: Record<string, Errand> = { fish: 'water', boat: 'water', trade: 'water', collect: 'water', gather: 'wood', forage: 'wood', hunt: 'game', build: 'yard', make: 'yard', keep: 'hearth', serve: 'hearth', host: 'hearth', lead: 'hearth', mind: 'hearth', mark: 'hearth', give: 'hearth' };
const LEAFY = new Set(['forest', 'rainforest', 'shrub', 'savanna', 'wetland', 'boreal']), OPEN = new Set(['grass', 'steppe', 'savanna', 'boreal', 'forest', 'shrub']);

export function leadingAct(work: Record<string, number> | undefined, id: string): string {
  let top = '', tv = 0; for (const [k, v] of Object.entries(work ?? {})) if (v > tv) { tv = v; top = k.split(':')[0]!; }
  if (top) return top;
  let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ['gather', 'fish', 'make', 'hunt'][h % 4]!;
}
export const errandOf = (act: string): Errand => ERRANDS[act] ?? 'hearth';

/** A walk from home to the ground that suits the errand, or none if nothing suits within reach. */
const gridCache = new WeakMap<readonly IsoTile[], Map<string, IsoTile>>();
export function errandRoute(tiles: readonly IsoTile[], home: WorldPoint, errand: Errand, key: number): WorldPoint[] {
  const reach = (errand === 'game' ? 16 : errand === 'hearth' ? 3 : errand === 'yard' ? 5 : 11) * ISO.stride;
  const wet = (q: IsoTile) => Number.isFinite(q.water) || q.river;
  let grid = gridCache.get(tiles); if (!grid) { grid = new Map(tiles.map(q => [`${q.i}:${q.j}`, q])); gridCache.set(tiles, grid); }
  const bank = (q: IsoTile) => !wet(q) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const n = grid.get(`${q.i + a!}:${q.j + b!}`); return n && wet(n); });
  const fits = (q: IsoTile) => wet(q) ? false : errand === 'water' ? bank(q) : errand === 'wood' ? LEAFY.has(q.cover) : errand === 'game' ? OPEN.has(q.cover) : q.cover !== 'rock';
  const near = tiles.filter(q => { const d = Math.hypot(q.gx - home.x, q.gz - home.y); return d > ISO.stride * 1.5 && d <= reach && fits(q); })
    .sort((a, b) => Math.hypot(a.gx - home.x, a.gz - home.y) - Math.hypot(b.gx - home.x, b.gz - home.y));
  const pool = errand === 'game' ? near.slice(-8) : near.slice(0, 8); if (!pool.length) return [];
  const t = pool[Math.floor(key * pool.length) % pool.length]!;
  return walkingRoute(tiles, home, { x: t.gx + ISO.stride / 2, y: t.gz + ISO.stride / 2 });
}

/** Where along a there-and-back route she stands at a time: rests at home, walks out, works a while, walks back. Returns [x, y, working]. */
export function alongRoute(home: WorldPoint, route: readonly WorldPoint[], time: number, phase: number, speed = 4): [number, number, boolean] {
  if (!route.length) return [home.x, home.y, false];
  const pts = [home, ...route]; let len = 0; const cum = [0]; for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y); cum.push(len); }
  const walk = len / speed, rest = 5, work = 7, cycle = 2 * walk + rest + work, t = (time + phase * 9) % cycle;
  let d: number, working = false;
  if (t < walk) d = t * speed; else if (t < walk + work) { d = len; working = true; } else if (t < 2 * walk + work) d = len - (t - walk - work) * speed; else d = 0;
  let k = 1; while (k < cum.length - 1 && cum[k]! < d) k++;
  const a = pts[k - 1]!, b = pts[k]!, span = cum[k]! - cum[k - 1]! || 1, f = Math.max(0, Math.min(1, (d - cum[k - 1]!) / span));
  return [a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, working];
}
