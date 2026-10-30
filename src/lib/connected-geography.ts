// Bounded priority-flood drainage and least-cost roads, derived from the same physical ground.
import { elevation, type Ground, type Point } from './hydrology';
import { withinSurvey, atlasRoads } from './atlas';
export interface DrainCell extends Point { id: number; height: number; filled: number; parent?: number; order: number; water: boolean; basin?: string }
export interface Waterway { points: Point[]; order: number }
export interface Geography { cells: DrainCell[]; rivers: Waterway[]; step: number; border: Point[] }
const cache = new Map<string, Geography>();
const roadCache = new WeakMap<Geography, Map<string,RoadPath[]>>();
const wet = (t?: string) => /^(lake|marsh|coast|river|island)$/.test(t ?? '');
export function connectedGeography(sites: Ground[], border: Point[], seed = 0): Geography {
  const key = JSON.stringify([seed, sites, border]); const hit = cache.get(key); if (hit) return hit;
  if (border.length < 3) return { cells: [], rivers: [], step: 2, border };
  const minX = Math.min(...border.map(p => p.x)), minY = Math.min(...border.map(p => p.y));
  const span = Math.max(Math.max(...border.map(p => p.x)) - minX, Math.max(...border.map(p => p.y)) - minY);
  const step = Math.max(1, span / 36), cells: DrainCell[] = [], lookup = new Map<string, number>();
  for (let row = 0; row <= 36; row++) for (let col = 0; col <= 36; col++) {
    const p = { x: minX + col * step, y: minY + row * step }; if (!withinSurvey(p, border)) continue;
    const id = cells.length, h = elevation(p, sites, seed);
    cells.push({ ...p, id, height: h, filled: Infinity, order: 1, water: false }); lookup.set(`${col},${row}`, id);
  }
  const neighbours = (cell: DrainCell) => {
    const col = Math.round((cell.x - minX) / step), row = Math.round((cell.y - minY) / step);
    return [[-1,0],[1,0],[0,-1],[0,1]].flatMap(([dx, dy]) => { const id = lookup.get(`${col + (dx ?? 0)},${row + (dy ?? 0)}`); return id === undefined ? [] : [id]; });
  };
  const queue: number[] = [], visited = new Set<number>(), settled: number[] = [];
  for (const cell of cells) if (neighbours(cell).length < 4) { cell.filled = cell.height; queue.push(cell.id); visited.add(cell.id); }
  while (queue.length) {
    queue.sort((a,b) => (cells[a]?.filled ?? 0) - (cells[b]?.filled ?? 0) || a-b);
    const id = queue.shift(); if (id === undefined) break; const cell = cells[id]; if (!cell) continue; settled.push(id);
    for (const n of neighbours(cell)) { const next = cells[n]; if (!next || visited.has(n)) continue; visited.add(n); next.parent = id; next.filled = Math.max(next.height, cell.filled + 0.00001); queue.push(n); }
  }
  const near = (p: Point) => cells.reduce<DrainCell | undefined>((best, c) => !best || Math.hypot(c.x-p.x,c.y-p.y) < Math.hypot(best.x-p.x,best.y-p.y) ? c : best, undefined);
  const active = new Set<number>();
  const starts = sites.filter(s => wet(s.terrain) || /mountain|hill/.test(s.terrain ?? ''));
  for (const source of starts) {
    let c = near(source); const seen = new Set<number>();
    while (c && !seen.has(c.id)) { seen.add(c.id); active.add(c.id); c = c.parent === undefined ? undefined : cells[c.parent]; }
    if (/lake|marsh|coast|island/.test(source.terrain ?? '')) for (const cell of cells) {
      const distance=Math.hypot(cell.x-source.x,cell.y-source.y);
      if (distance <= step * (source.terrain === 'lake' || source.terrain==='island' ? 2 : 1.5) && (source.terrain!=='island' || distance>step)) { cell.water = true; cell.basin = `${source.x},${source.y}`; }
    }
  }
  const incoming = new Map<number, number[]>();
  for (const id of [...settled].reverse()) {
    const c = cells[id]; if (!c || !active.has(id)) continue;
    const orders = incoming.get(id) ?? [], max = Math.max(1,...orders);
    c.order = max + (orders.filter(x => x === max).length >= 2 ? 1 : 0);
    if (c.parent !== undefined) { incoming.set(c.parent, [...(incoming.get(c.parent) ?? []), c.order]); }
  }
  const rivers: Waterway[] = [];
  for (const id of active) { const c = cells[id], to = c?.parent === undefined ? undefined : cells[c.parent]; if (c && to) rivers.push({ points: [c,to], order: c.order }); }
  const result = { cells, rivers, step, border }; if (cache.size >= 4) cache.clear(); cache.set(key,result); return result;
}
export interface RoadPath { from: string; to: string; points: Point[]; crossings: Point[] }
export function terrainRoads<T extends Point & { id: string }>(nodes: T[], geo: Geography): RoadPath[] {
  const key=JSON.stringify(nodes.map(n=>[n.id,n.x,n.y]));
  const cached=roadCache.get(geo)?.get(key); if(cached)return cached;
  const cells = geo.cells, step = geo.step;
  const nearest = (p: Point) => cells.reduce<DrainCell | undefined>((a,c) => !a || Math.hypot(c.x-p.x,c.y-p.y)<Math.hypot(a.x-p.x,a.y-p.y) ? c : a, undefined);
  const waterIds = new Set(cells.filter(c => c.water).map(c => c.id));
  for (const r of geo.rivers) for (const p of r.points) { const c = nearest(p); if (c) waterIds.add(c.id); }
  const adjacent = new Map<number, DrainCell[]>();
  const coord = new Map(cells.map(c => [`${Math.round(c.x/step)},${Math.round(c.y/step)}`,c]));
  for (const c of cells) { const x=Math.round(c.x/step),y=Math.round(c.y/step); adjacent.set(c.id,[[-1,0],[1,0],[0,-1],[0,1]].flatMap(([dx,dy]) => { const n=coord.get(`${x+(dx ?? 0)},${y+(dy ?? 0)}`); return n ? [n] : []; })); }
  const roads = atlasRoads([...nodes].sort((a,b)=>a.id.localeCompare(b.id))).map(([a,b]) => {
    const start=nearest(a),end=nearest(b); if (!start || !end) return { from:a.id,to:b.id,points:[a,b],crossings:[] };
    const cost=new Map<number,number>([[start.id,0]]), prev=new Map<number,number>(), pending=[start.id], done=new Set<number>();
    while(pending.length) { pending.sort((a,b)=>(cost.get(a) ?? Infinity)-(cost.get(b) ?? Infinity)||a-b); const id=pending.shift(); if(id===undefined)break; if(done.has(id))continue; done.add(id); if(id===end.id)break; const c=cells[id]; if(!c)continue;
      for(const n of adjacent.get(id) ?? []) { const v=(cost.get(id) ?? 0)+1+Math.abs(n.height-c.height)*12+(waterIds.has(n.id)?8:0); if(v<(cost.get(n.id) ?? Infinity)) {cost.set(n.id,v);prev.set(n.id,id);pending.push(n.id);} }
    }
    const path: DrainCell[]=[]; let cur: number | undefined=end.id; const seen=new Set<number>(); while(cur!==undefined&&!seen.has(cur)){ seen.add(cur); const c=cells[cur]; if(c)path.push(c);cur=prev.get(cur); }
    path.reverse(); return {from:a.id,to:b.id,points:[a,...path,b],crossings:path.filter(c=>waterIds.has(c.id))};
  });
  const map=roadCache.get(geo) ?? new Map<string,RoadPath[]>();if(map.size>3)map.clear();map.set(key,roads);roadCache.set(geo,map);return roads;
}
export const pointPath = (ps: Point[]) => ps.map((p,i)=>`${i?'L':'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
