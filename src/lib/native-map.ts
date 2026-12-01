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
import { TERRACE, terrace } from './native-terrace';
import { EROS, drain, erode, runoffSources, riverMask } from './native-erosion';
import { CLIM, climateOf, biomeOf, BIOMES, type Biome, type Climate } from './native-climate';
import { EARTH, earthActive, earthUnit } from './native-earth';
import type { NativeCivilization } from './native-civilization';

export const MAP = { size: 96, riverAt: 0.012, blend: 3, erode: true };
export type Cover = Biome;
export type Layer = 'soil' | 'clay' | 'sand' | 'gravel' | 'bedrock' | 'ash' | 'orogen';
export interface MapSite { id: string; name: string; tx: number; ty: number; cell: number }
export interface MapKind { id: string; niche: string; tx: number; ty: number; cell: number }
export interface WorldMap {
  w: number; h: number; seaLevel: number;
  /** Per tile (row-major): height 0..1, wetness 0..1, flow accumulation (tiles draining through), cell id, cover index, top layer index. */
  height: Float32Array; wet: Float32Array; acc: Float32Array; cell: Int32Array; cover: Uint8Array; sea: Uint8Array; river: Uint8Array; strata: Uint8Array;
  /** What the water cut from each tile, what it laid there, and where hard rock stands in a face. */
  carved: Float32Array; laid: Float32Array; cliff: Uint8Array;
  covers: readonly Cover[]; layers: readonly Layer[]; temp: Float32Array; rain: Float32Array; climate: Climate;
  sites: MapSite[]; /** how many settlements the world had when this was made */ nsites?: number; kinds: MapKind[];
  at: (x: number, y: number) => { tx: number; ty: number };
}
export const COVERS: readonly Cover[] = BIOMES;
/** Cover groups the other systems read: what is wooded, what is scrub, what grows grass or thatch. */
export const WOODED = new Set<Cover>(['forest', 'boreal', 'rainforest']), SCRUBBY = new Set<Cover>(['shrub', 'steppe', 'savanna', 'tundra']), GRASSY = new Set<Cover>(['grass', 'steppe', 'savanna', 'shrub', 'wetland']);
export const coverAt = (m: { cover: Uint8Array; covers: readonly Cover[] }, i: number) => m.covers[m.cover[i]!]!;
export const LAYERS: readonly Layer[] = ['soil', 'clay', 'sand', 'gravel', 'bedrock', 'ash', 'orogen'];

const cache = new WeakMap<object, WorldMap>();
const groundOf = (w: NativeCivilization): Terrain => { const seed = w.descent.seed; let f = startFlow(seed); while (f.time < PROLOGUE_SECONDS) f = stepFlow(f, 1 / 30); return terrainAt(settleTerrain(f), planGeology(settleTerrain(f), w.descent.pav, seed), 1); };

function fineClimate(c: { n: number; S: number; height: Float32Array; sea: Uint8Array; seaLevel: number; seed: number; pav: unknown }) {
  const { n, S, height, sea } = c, m = n / S, M = m * m, hC = new Float32Array(M), seaC = new Uint8Array(M);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { let h = 0, sc = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (j * S + y) * n + i * S + x; h += height[k]!; sc += sea[k]!; } hC[j * m + i] = h / (S * S); seaC[j * m + i] = sc * 2 > S * S ? 1 : 0; }
  const base = climateOf({ n: m, height: hC, sea: seaC, seaLevel: c.seaLevel, seed: c.seed, pav: c.pav as never }), N = n * n;
  const up = (a: Float32Array, i: number, j: number) => { const fu = (i + 0.5) / S - 0.5, fv = (j + 0.5) / S - 0.5, x0 = Math.max(0, Math.min(m - 1, Math.floor(fu))), y0 = Math.max(0, Math.min(m - 1, Math.floor(fv))), x1 = Math.min(m - 1, x0 + 1), y1 = Math.min(m - 1, y0 + 1), tx = Math.max(0, Math.min(1, fu - x0)), ty = Math.max(0, Math.min(1, fv - y0));
    return a[y0 * m + x0]! * (1 - tx) * (1 - ty) + a[y0 * m + x1]! * tx * (1 - ty) + a[y1 * m + x0]! * (1 - tx) * ty + a[y1 * m + x1]! * tx * ty; };
  let lo = Infinity, hi = -Infinity; for (let k = 0; k < M; k++) if (!seaC[k]) { lo = Math.min(lo, hC[k]!); hi = Math.max(hi, hC[k]!); } const bs = seaC.some(v => v) ? Math.min(lo, c.seaLevel) : lo;
  const alt = new Float32Array(N), temp = new Float32Array(N), rain = new Float32Array(N), aridity = new Float32Array(N), swing = new Float32Array(N);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, a = sea[k] ? 0 : Math.max(0, Math.min(1, (height[k]! - bs) / Math.max(1e-6, hi - bs))), a0 = up(base.alt, i, j);
    alt[k] = a; temp[k] = Math.max(0, Math.min(1, up(base.temp, i, j) - CLIM.LAPSE * (a - a0))); rain[k] = up(base.rain, i, j); aridity[k] = sea[k] ? 1 : up(base.aridity, i, j); swing[k] = up(base.swing, i, j); }
  return { alt, temp, swing, rain, aridity, windDeg: base.windDeg, dir: base.dir };
}

/** Relief finer than the cells: octaves of value noise whose size and sharpness follow the rock (hard and uplifted rock is steep and ridged, soft rock gentle). Deterministic in the seed and the position. */
const vn = (seed: number, x: number, y: number, o: number) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), h = (a: number, b: number) => (hash(`${seed}:r${o}:${a}:${b}`) % 10007) / 10007;
  return h(xi, yi) * (1 - sx) * (1 - sy) + h(xi + 1, yi) * sx * (1 - sy) + h(xi, yi + 1) * (1 - sx) * sy + h(xi + 1, yi + 1) * sx * sy; };
function reliefAt(seed: number, u: number, v: number, c: TerrainCell, S: number): number {
  const hard = c.substrate?.hardness ?? 0.4, lift = c.rock === 'orogen' || c.rock === 'volcano' ? 1 : 0, amp = 0.006 + 0.022 * hard + 0.03 * lift, ridge = 0.3 + 0.7 * hard;
  let sum = 0, a = 1, f = 0.9; for (let o = 0; o < 6 && f <= Math.max(1.2, S / 3); o++) { const n = vn(seed, u * f, v * f, o), r = 1 - Math.abs(2 * n - 1); sum += a * ((1 - ridge) * (n - 0.5) * 2 + ridge * (r - 0.5) * 2); a *= 0.52; f *= 2.1; }
  return amp * sum * 0.6;
}

export function mapOf(w: NativeCivilization, size = MAP.size): WorldMap {
  const hit = cache.get(w.descent.radiation.nodes); if (hit && hit.w === size && hit.nsites === w.sites.length) return hit; // settlements bud off as a people grow: a map built before they stood is built again
  const t = groundOf(w), cells = t.cells, n = size, N = n * n, seed = w.descent.seed;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const c of cells) { x0 = Math.min(x0, c.x - c.r); x1 = Math.max(x1, c.x + c.r); y0 = Math.min(y0, c.y - c.r); y1 = Math.max(y1, c.y + c.r); }
  const sx = (x1 - x0) / n, sy = (y1 - y0) / n, at = (x: number, y: number) => ({ tx: Math.max(0, Math.min(n - 1, Math.floor((x - x0) / sx))), ty: Math.max(0, Math.min(n - 1, Math.floor((y - y0) / sy))) });
  const height = new Float32Array(N), wet = new Float32Array(N), cellA = new Int32Array(N), seaA = new Uint8Array(N), cover = new Uint8Array(N), river = new Uint8Array(N), strata = new Uint8Array(N);
  const eMin = Math.min(...cells.map(c => c.elev)), eMax = Math.max(...cells.map(c => c.elev)), ev = (c: TerrainCell) => (c.elev - eMin) / Math.max(1e-9, eMax - eMin);
  // Height and wetness blend the nearest cells by closeness, so ground rolls between them instead of stepping; the cell nearest owns the tile.
  const near: { c: TerrainCell; d: number }[] = [];
  // Finer than the simulation's own map: look only at cells near each tile (a bucket grid), and add fine relief whose roughness follows the rock.
  const S = n / MAP.size, fine = S > 1, rMax = Math.max(...cells.map(c => c.r)), gx = Math.max(1, Math.ceil((x1 - x0) / rMax)), gy = Math.max(1, Math.ceil((y1 - y0) / rMax)), grid: TerrainCell[][] = fine ? Array.from({ length: gx * gy }, () => []) : [];
  const bucket = (x: number, y: number) => [Math.max(0, Math.min(gx - 1, Math.floor((x - x0) / rMax))), Math.max(0, Math.min(gy - 1, Math.floor((y - y0) / rMax)))] as const;
  if (fine) for (const c of cells) { const [bx, by] = bucket(c.x, c.y); grid[by * gx + bx]!.push(c); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const px = x0 + (i + 0.5) * sx, py = y0 + (j + 0.5) * sy; near.length = 0;
    if (fine) { const [bx, by] = bucket(px, py); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const gxx = bx + dx, gyy = by + dy; if (gxx < 0 || gyy < 0 || gxx >= gx || gyy >= gy) continue; for (const c of grid[gyy * gx + gxx]!) near.push({ c, d: Math.hypot(px - c.x, py - c.y) / c.r }); } }
    if (near.length < MAP.blend) { near.length = 0; for (const c of cells) { const d = Math.hypot(px - c.x, py - c.y) / c.r; near.push({ c, d }); } }
    near.sort((a, b) => a.d - b.d); const k = near.slice(0, MAP.blend); let wsum = 0, hh = 0, ww = 0, sea = 0;
    for (const { c, d } of k) { const wt = 1 / (0.15 + d * d); wsum += wt; hh += wt * ev(c); ww += wt * c.moist; sea += wt * (c.sea ? 1 : 0); }
    const o = near[0]!, idx = j * n + i, noise = ((hash(`${seed}:tile:${i}:${j}`) % 1000) / 1000 - 0.5) * 0.02;
    const rel = fine ? reliefAt(seed, i / S, j / S, o.c, S) : 0; height[idx] = earthActive() ? Math.max(0, Math.min(1, earthUnit((i + 0.5) / n, (j + 0.5) / n) + noise * 0.1)) : Math.max(0, Math.min(1, hh / wsum + noise + rel)); wet[idx] = ww / wsum; cellA[idx] = o.c.id; seaA[idx] = earthActive() ? 0 : sea / wsum > 0.5 ? 1 : 0;
  }
  const seaLevel = (() => { const sorted = [...height].filter((_, i) => seaA[i]).sort((a, b) => a - b); return sorted.length ? sorted[Math.floor(sorted.length * 0.9)]! : 0; })();
  // The ground is worn by water over time (native-erosion.ts): valleys cut, ranges held up, hard rock left in faces, silt laid on low flat ground and at river mouths.
  const hard = new Float32Array(N), upl = new Uint8Array(N), rainA = new Float32Array(N); for (let i = 0; i < N; i++) { const c = cells[cellA[i]!]!; hard[i] = c.substrate?.hardness ?? 0.4; upl[i] = c.rock === 'orogen' || c.rock === 'volcano' ? 1 : 0; rainA[i] = Math.min(1, 0.3 + c.moist); }
  const eroded = MAP.erode && !earthActive() ? erode({ n, height, sea: seaA, hardness: hard, uplift: upl, rain: rainA, scale: Math.sqrt(S), steps: Math.round(EROS.steps * Math.sqrt(S)) }) : undefined;
  // Beds of hard and soft rock leave the slopes as treads and risers (native-terrace.ts); done before drainage so streams run level along a tread and fall over a riser.
  const terr = TERRACE.on ? terrace(height, seaA, hard, n, seaLevel, seed) : undefined; if (terr && eroded) for (let i = 0; i < N; i++) if (terr.face[i] && hard[i]! > 0.3) eroded.cliff[i] = 1;
  const dr = drain(height, seaA, n), filled = dr.filled, accA = dr.acc;
  let maxAcc = 0; for (let i = 0; i < accA.length; i++) if (accA[i]! > maxAcc) maxAcc = accA[i]!;
  // Climate is a large-scale thing: on a finer grid it is worked out on the 96-tile map from block-averaged ground, then spread smoothly over the fine tiles, with each tile's own height
  // adjusting its temperature and altitude. (Moisture swept tile by tile would change with the tile count, and noise peaks would drag every altitude down.)
  const clim = fine ? fineClimate({ n, S, height, sea: seaA, seaLevel, seed, pav: w.descent.pav }) : climateOf({ n, height, sea: seaA, seaLevel, seed, pav: w.descent.pav });
  // Real ground carries its real climate (native-earth.ts: humid and temperate, mapped to the engine's 0..1 axes); the invented climate would make Johnstown a desert.
  if (earthActive()) { const C = EARTH.climate; for (let i = 0; i < N; i++) { const u = height[i]!; clim.temp[i] = C.temp - C.lapse * u; clim.rain[i] = C.rain; clim.aridity[i] = C.aridity; clim.alt[i] = C.alt * u; } }
  // Catchment area remains `acc` for existing ecology readers; discharge is
  // separately accumulated net rain. Dry worlds do not acquire tile-count rivers.
  // On real ground the rock and rain behind this map are invented, so water collects by catchment alone and the threshold is the section's own (EARTH.riverAt).
  const discharge=drain(height,seaA,n,earthActive()?undefined:runoffSources(clim.rain,hard,clim.temp));
  river.set(riverMask(discharge,seaA,(earthActive()?(n>MAP.size?EARTH.fineRiverAt:EARTH.riverAt):.0015)*N));
  const brine = (w.descent.pav as { mineralPrecipitation?: string }).mineralPrecipitation === 'evaporite-brine';
  for (let i = 0; i < N; i++) {
    const c = cells[cellA[i]!]!, flowW = Math.min(1, Math.log1p(accA[i]!) / Math.log1p(maxAcc)), lake = filled[i]! - height[i]! > 0.004;
    wet[i] = Math.min(1, 0.6 * clim.rain[i]! + 0.45 * flowW + (lake ? 0.3 : 0));
    const h = height[i]!, rock = earthActive() ? undefined : c.rock; // real ground has no invented volcano or range under it
    // Strata: what lies at the top follows the ground: rivers lay gravel and sand, wet low ground clay and soil, ridges and volcanoes show their rock.
    strata[i] = rock === 'volcano' ? LAYERS.indexOf('ash') : rock === 'orogen' ? LAYERS.indexOf('orogen') : river[i] ? LAYERS.indexOf('gravel') : (earthActive() ? 0.4 : (c.substrate?.hardness ?? 0.4)) > 0.7 ? LAYERS.indexOf('bedrock') : wet[i]! > 0.6 && h < 0.45 ? LAYERS.indexOf('clay') : h < 0.3 && wet[i]! < 0.4 ? LAYERS.indexOf('sand') : LAYERS.indexOf('soil');
    const collects = lake || river[i] === 1 || (h < 0.4 && flowW > 0.55), salt = (brine ? 0.6 : 0.2) * (1 - wet[i]!) * (1 - h);
    cover[i] = BIOMES.indexOf(biomeOf(clim.temp[i]!, clim.rain[i]!, clim.aridity[i]!, clim.alt[i]!, { layer: LAYERS[strata[i]!]!, salt, collects }, !!seaA[i]));
  }
  const placed = placeLineages(t, w.descent.radiation.nodes.filter(x => x.niche !== 'virus'), seed);
  const cellsFor = foundSiteCells(t, w.sites.map(s => placed.get(s.ecologyId)?.cell));
  // A settlement stands on dry ground: if its cell's centre is under liquid, on the nearest tile that is not.
  const landNear = (p: { tx: number; ty: number }) => { if (!seaA[p.ty * n + p.tx]) return p; for (let r = 1; r < n; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = p.tx + dx, y = p.ty + dy; if (x >= 0 && y >= 0 && x < n && y < n && !seaA[y * n + x]) return { tx: x, ty: y }; } return p; };
  const sites: MapSite[] = w.sites.flatMap((s, i) => { if (s.at) return [{ id: s.id, name: s.name, tx: s.at.tx, ty: s.at.ty, cell: cellA[s.at.ty * n + s.at.tx]! }]; const k = cellsFor[i], c = k === undefined ? undefined : cells[k]; if (!c) return []; const p = landNear(at(c.x, c.y)); return [{ id: s.id, name: s.name, tx: p.tx, ty: p.ty, cell: c.id }]; });
  const kinds: MapKind[] = [...placed.values()].filter(p => p.node.extinctAt === undefined).map(p => { const q = at(p.x, p.y); return { id: p.node.id, niche: p.node.niche, tx: q.tx, ty: q.ty, cell: p.cell }; });
  const map: WorldMap = { nsites: w.sites.length, w: n, h: n, seaLevel, height, wet, acc: accA, cell: cellA, cover, sea: seaA, river, strata, carved: eroded?.carved ?? new Float32Array(N), laid: eroded?.laid ?? new Float32Array(N), cliff: eroded?.cliff ?? new Uint8Array(N), covers: COVERS, layers: LAYERS, temp: clim.temp, rain: clim.rain, climate: clim, sites, kinds, at };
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
  return { w: m.w, h: m.h, seaLevel: m.seaLevel, covers: m.covers, layers: m.layers, height: Array.from(m.height, v => +v.toFixed(3)), wet: Array.from(m.wet, v => +v.toFixed(3)), temp: Array.from(m.temp, v => +v.toFixed(3)), rain: Array.from(m.rain, v => +v.toFixed(3)), windDeg: m.climate.windDeg, cover: Array.from(m.cover), river: Array.from(m.river), cliff: Array.from(m.cliff), carved: Array.from(m.carved, v => +v.toFixed(3)), laid: Array.from(m.laid, v => +v.toFixed(3)), strata: Array.from(m.strata), sea: Array.from(m.sea),
    sites: m.sites, kinds: m.kinds, people: w.people.filter(p => p.diedAt === undefined).map(p => ({ id: p.id, site: p.siteId, ...personTile(w, m, p.id, p.siteId) })) };
}
