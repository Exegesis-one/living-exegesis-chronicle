// The world as a place: a tile grid read from the ground the opening already settled (the cells of the tessellation, their
// geology, water cycle and substrate in world-canvas.ts, geology.ts and terrain-water-cycle.ts), not drawn afresh. Height is
// the cells' own elevation blended smoothly between them; the sea is where the cells stand under liquid; rivers are found
// again on the tile heights by flow (priority-flood so every tile drains) and run where much collects; each tile's soil,
// strata and cover follow from its height, wetness, rock and the substrate of its cell. The sites the people live at are
// placed on their founding cells, and every living kind on the cell its lineage was placed. Nothing is stored: pure,
// deterministic, cached per world. Resolution and the thresholds are engine posits.
import { startFlow, stepFlow, PROLOGUE_SECONDS } from './primordial-flow';
import { settleTerrain, placeLineages, foundSiteCells, type Terrain, type TerrainCell } from './world-canvas';
import { planGeology, terrainAt } from './geology';
import { hash } from './library';
import { climateOf, biomeOf, BIOMES, type Biome, type Climate } from './native-climate';
import type { NativeCivilization } from './native-civilization';

export const MAP = { size: 96, riverAt: 0.012, blend: 3 };
export type Cover = Biome;
export type Layer = 'soil' | 'clay' | 'sand' | 'gravel' | 'bedrock' | 'ash' | 'orogen';
export interface MapSite { id: string; name: string; tx: number; ty: number; cell: number }
export interface MapKind { id: string; niche: string; tx: number; ty: number; cell: number }
export interface WorldMap {
  w: number; h: number; seaLevel: number;
  /** Per tile (row-major): height 0..1, wetness 0..1, flow accumulation (tiles draining through), cell id, cover index, top layer index. */
  height: Float32Array; wet: Float32Array; acc: Float32Array; cell: Int32Array; cover: Uint8Array; sea: Uint8Array; river: Uint8Array; strata: Uint8Array;
  covers: readonly Cover[]; layers: readonly Layer[]; temp: Float32Array; rain: Float32Array; climate: Climate;
  sites: MapSite[]; kinds: MapKind[];
  at: (x: number, y: number) => { tx: number; ty: number };
}
export const COVERS: readonly Cover[] = BIOMES;
/** Cover groups the other systems read: what is wooded, what is scrub, what grows grass or thatch. */
export const WOODED = new Set<Cover>(['forest', 'boreal', 'rainforest']), SCRUBBY = new Set<Cover>(['shrub', 'steppe', 'savanna', 'tundra']), GRASSY = new Set<Cover>(['grass', 'steppe', 'savanna', 'shrub', 'wetland']);
export const coverAt = (m: { cover: Uint8Array; covers: readonly Cover[] }, i: number) => m.covers[m.cover[i]!]!;
export const LAYERS: readonly Layer[] = ['soil', 'clay', 'sand', 'gravel', 'bedrock', 'ash', 'orogen'];

const cache = new WeakMap<object, WorldMap>();
const groundOf = (w: NativeCivilization): Terrain => { const seed = w.descent.seed; let f = startFlow(seed); while (f.time < PROLOGUE_SECONDS) f = stepFlow(f, 1 / 30); return terrainAt(settleTerrain(f), planGeology(settleTerrain(f), w.descent.pav, seed), 1); };

export function mapOf(w: NativeCivilization, size = MAP.size): WorldMap {
  const hit = cache.get(w.descent.radiation.nodes); if (hit && hit.w === size) return hit;
  const t = groundOf(w), cells = t.cells, n = size, N = n * n, seed = w.descent.seed;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const c of cells) { x0 = Math.min(x0, c.x - c.r); x1 = Math.max(x1, c.x + c.r); y0 = Math.min(y0, c.y - c.r); y1 = Math.max(y1, c.y + c.r); }
  const sx = (x1 - x0) / n, sy = (y1 - y0) / n, at = (x: number, y: number) => ({ tx: Math.max(0, Math.min(n - 1, Math.floor((x - x0) / sx))), ty: Math.max(0, Math.min(n - 1, Math.floor((y - y0) / sy))) });
  const height = new Float32Array(N), wet = new Float32Array(N), accA = new Float32Array(N), cellA = new Int32Array(N), seaA = new Uint8Array(N), cover = new Uint8Array(N), river = new Uint8Array(N), strata = new Uint8Array(N);
  const eMin = Math.min(...cells.map(c => c.elev)), eMax = Math.max(...cells.map(c => c.elev)), ev = (c: TerrainCell) => (c.elev - eMin) / Math.max(1e-9, eMax - eMin);
  // Height and wetness blend the nearest cells by closeness, so ground rolls between them instead of stepping; the cell nearest owns the tile.
  const near: { c: TerrainCell; d: number }[] = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const px = x0 + (i + 0.5) * sx, py = y0 + (j + 0.5) * sy; near.length = 0;
    for (const c of cells) { const d = Math.hypot(px - c.x, py - c.y) / c.r; near.push({ c, d }); }
    near.sort((a, b) => a.d - b.d); const k = near.slice(0, MAP.blend); let wsum = 0, hh = 0, ww = 0, sea = 0;
    for (const { c, d } of k) { const wt = 1 / (0.15 + d * d); wsum += wt; hh += wt * ev(c); ww += wt * c.moist; sea += wt * (c.sea ? 1 : 0); }
    const o = near[0]!, idx = j * n + i, noise = ((hash(`${seed}:tile:${i}:${j}`) % 1000) / 1000 - 0.5) * 0.02;
    height[idx] = Math.max(0, Math.min(1, hh / wsum + noise)); wet[idx] = ww / wsum; cellA[idx] = o.c.id; seaA[idx] = sea / wsum > 0.5 ? 1 : 0;
  }
  const seaLevel = (() => { const sorted = [...height].filter((_, i) => seaA[i]).sort((a, b) => a - b); return sorted.length ? sorted[Math.floor(sorted.length * 0.9)]! : 0; })();
  // Every tile drains: priority-flood from the sea and the edge, then accumulate along steepest descent.
  const filled = Float32Array.from(height), done = new Uint8Array(N), order: number[] = [], heap: number[] = [];
  const push = (i: number) => { heap.push(i); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (filled[heap[p]!]! <= filled[heap[c]!]!) break; [heap[p], heap[c]] = [heap[c]!, heap[p]!]; c = p; } };
  const pop = () => { const top = heap[0]!, last = heap.pop()!; if (heap.length) { heap[0] = last; let c = 0; for (;;) { let m = c; const l = 2 * c + 1, r = l + 1; if (l < heap.length && filled[heap[l]!]! < filled[heap[m]!]!) m = l; if (r < heap.length && filled[heap[r]!]! < filled[heap[m]!]!) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c]!, heap[m]!]; c = m; } } return top; };
  for (let i = 0; i < N; i++) { const x = i % n, y = (i / n) | 0; if (seaA[i] || x === 0 || y === 0 || x === n - 1 || y === n - 1) { done[i] = 1; push(i); } }
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const, to = new Int32Array(N).fill(-1);
  while (heap.length) { const i = pop(); order.push(i); const x = i % n, y = (i / n) | 0; for (const [dx, dy] of dirs) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue; const j = ny * n + nx; if (done[j]) continue; done[j] = 1; to[j] = i; filled[j] = Math.max(filled[j]!, filled[i]! + 1e-5); push(j); } }
  for (let i = 0; i < N; i++) accA[i] = 1; for (let k = order.length - 1; k >= 0; k--) { const i = order[k]!; if (to[i]! >= 0) accA[to[i]!]! += accA[i]!; }
  const maxAcc = Math.max(...accA);
  const clim = climateOf({ n, height, sea: seaA, seaLevel, seed, pav: w.descent.pav });
  const brine = (w.descent.pav as { mineralPrecipitation?: string }).mineralPrecipitation === 'evaporite-brine';
  for (let i = 0; i < N; i++) {
    const c = cells[cellA[i]!]!, flowW = Math.min(1, Math.log1p(accA[i]!) / Math.log1p(maxAcc)), lake = filled[i]! - height[i]! > 0.004;
    river[i] = !seaA[i] && accA[i]! / N >= MAP.riverAt ? 1 : 0; wet[i] = Math.min(1, 0.6 * clim.rain[i]! + 0.45 * flowW + (lake ? 0.3 : 0));
    const h = height[i]!, rock = c.rock;
    // Strata: what lies at the top follows the ground: rivers lay gravel and sand, wet low ground clay and soil, ridges and volcanoes show their rock.
    strata[i] = rock === 'volcano' ? LAYERS.indexOf('ash') : rock === 'orogen' ? LAYERS.indexOf('orogen') : river[i] ? LAYERS.indexOf('gravel') : (c.substrate?.hardness ?? 0.4) > 0.7 ? LAYERS.indexOf('bedrock') : wet[i]! > 0.6 && h < 0.45 ? LAYERS.indexOf('clay') : h < 0.3 && wet[i]! < 0.4 ? LAYERS.indexOf('sand') : LAYERS.indexOf('soil');
    const collects = lake || river[i] === 1 || (h < 0.4 && flowW > 0.55), salt = (brine ? 0.6 : 0.2) * (1 - wet[i]!) * (1 - h);
    cover[i] = BIOMES.indexOf(biomeOf(clim.temp[i]!, clim.rain[i]!, clim.aridity[i]!, clim.alt[i]!, { layer: LAYERS[strata[i]!]!, salt, collects }, !!seaA[i]));
  }
  const placed = placeLineages(t, w.descent.radiation.nodes.filter(x => x.niche !== 'virus'), seed);
  const cellsFor = foundSiteCells(t, w.sites.map(s => placed.get(s.ecologyId)?.cell));
  // A settlement stands on dry ground: if its cell's centre is under liquid, on the nearest tile that is not.
  const landNear = (p: { tx: number; ty: number }) => { if (!seaA[p.ty * n + p.tx]) return p; for (let r = 1; r < n; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = p.tx + dx, y = p.ty + dy; if (x >= 0 && y >= 0 && x < n && y < n && !seaA[y * n + x]) return { tx: x, ty: y }; } return p; };
  const sites: MapSite[] = w.sites.flatMap((s, i) => { const k = cellsFor[i], c = k === undefined ? undefined : cells[k]; if (!c) return []; const p = landNear(at(c.x, c.y)); return [{ id: s.id, name: s.name, tx: p.tx, ty: p.ty, cell: c.id }]; });
  const kinds: MapKind[] = [...placed.values()].filter(p => p.node.extinctAt === undefined).map(p => { const q = at(p.x, p.y); return { id: p.node.id, niche: p.node.niche, tx: q.tx, ty: q.ty, cell: p.cell }; });
  const map: WorldMap = { w: n, h: n, seaLevel, height, wet, acc: accA, cell: cellA, cover, sea: seaA, river, strata, covers: COVERS, layers: LAYERS, temp: clim.temp, rain: clim.rain, climate: clim, sites, kinds, at };
  cache.set(w.descent.radiation.nodes, map); return map;
}

/** Where a person is on the map: at their site, a little off it by who they are, and further out while on a trip. */
export function personTile(w: NativeCivilization, m: WorldMap, personId: string, siteId: string, trip = 0): { tx: number; ty: number } {
  const s = m.sites.find(x => x.id === siteId) ?? m.sites[0]; if (!s) return { tx: 0, ty: 0 };
  const h = hash(`${w.descent.seed}:at:${personId}`), a = ((h >>> 4) % 628) / 100, d = 1 + ((h >>> 12) % 30) / 10 + trip * 6;
  return { tx: Math.max(0, Math.min(m.w - 1, Math.round(s.tx + Math.cos(a) * d))), ty: Math.max(0, Math.min(m.h - 1, Math.round(s.ty + Math.sin(a) * d))) };
}

/** A plain-data snapshot for a viewer: typed arrays become arrays, everything else as is. */
export function mapSnapshot(w: NativeCivilization, size = MAP.size) {
  const m = mapOf(w, size);
  return { w: m.w, h: m.h, seaLevel: m.seaLevel, covers: m.covers, layers: m.layers, height: Array.from(m.height, v => +v.toFixed(3)), wet: Array.from(m.wet, v => +v.toFixed(3)), temp: Array.from(m.temp, v => +v.toFixed(3)), rain: Array.from(m.rain, v => +v.toFixed(3)), windDeg: m.climate.windDeg, cover: Array.from(m.cover), river: Array.from(m.river), strata: Array.from(m.strata), sea: Array.from(m.sea),
    sites: m.sites, kinds: m.kinds, people: w.people.filter(p => p.diedAt === undefined).map(p => ({ id: p.id, site: p.siteId, ...personTile(w, m, p.id, p.siteId) })) };
}
