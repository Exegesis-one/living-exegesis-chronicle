// Climate from the ground and the world's own parameters, then biome from climate and ground.
//  - WARMTH: the planet's energy regime sets the mean; it falls with height (lapse) and toward the poles (the map's north-south
//    axis), and the sea moderates it (land far from sea swings more between seasons).
//  - MOISTURE: air crosses the map in the prevailing wind direction (the same one the weather uses). Over the sea it takes up
//    water as fast as it is warm and the solvent is volatile; over land it loses water as rain (a steady fraction, and much
//    more where it is forced up a slope), and takes a little back from wet ground. So windward slopes and coasts are wet, and
//    the ground behind a range or far inland is dry: rain shadow and continentality are not drawn, they fall out of the sweep.
//  - ARIDITY is rain against what the warmth could evaporate.
//  - BIOME is read from warmth, aridity and the ground (rock, sand, salt, ash, water collecting): ice, tundra, boreal forest,
//    temperate forest, grassland, steppe, shrubland, savanna, rainforest, desert, salt flat, bare rock, alpine, wetland.
//    The classes and thresholds are engine posits (a Whittaker-style partition), the numbers they read are derived.
import type { PlanetaryAffordanceVector } from './planetary-affordance';

export const BIOMES = ['sea', 'ice', 'tundra', 'boreal', 'forest', 'grass', 'steppe', 'shrub', 'savanna', 'rainforest', 'desert', 'saltflat', 'rock', 'alpine', 'wetland', 'barrens'] as const;
export type Biome = typeof BIOMES[number];
export const CLIM = { LAPSE: 0.35, POLE: 0.3, SEA_PICKUP: 0.12, RAIN_BASE: 0.05, RAIN_LIFT: 9, LAND_RETURN: 0.06, TREELINE: 0.62 };
const ENERGY: Record<PlanetaryAffordanceVector['energyFlux'], number> = { 'high-periodic': 0.62, 'steady-thermal': 0.6, 'chaotic-flaring': 0.55, 'low-geothermal': 0.38 };
const VOLATILE: Record<PlanetaryAffordanceVector['fluidMedium'], number> = { 'aqueous-rapid': 1, 'viscous-hydrocarbon': 0.4, ammoniacal: 0.9, 'vapor-sparse': 0.2 };

export interface ClimateIn { n: number; height: Float32Array; sea: Uint8Array; seaLevel: number; seed: number; pav?: PlanetaryAffordanceVector }
export interface Climate { alt: Float32Array; temp: Float32Array; swing: Float32Array; rain: Float32Array; aridity: Float32Array; windDeg: number; dir: { x: number; y: number } }
export function climateOf(c: ClimateIn): Climate {
  const { n, height, sea, seaLevel } = c, N = n * n, mean = ENERGY[c.pav?.energyFlux ?? 'steady-thermal'] ?? 0.55, vol = VOLATILE[c.pav?.fluidMedium ?? 'aqueous-rapid'] ?? 1;
  const windDeg = c.seed % 360, ang = (windDeg + 180) * Math.PI / 180, dir = { x: Math.sin(ang), y: -Math.cos(ang) };
  // distance to the sea (tiles) by a two-pass sweep, for moderation
  const dist = new Float32Array(N).fill(1e9); for (let i = 0; i < N; i++) if (sea[i]) dist[i] = 0;
  for (let pass = 0; pass < 2; pass++) for (let k = 0; k < N; k++) { const i = pass ? N - 1 - k : k, x = i % n, y = (i / n) | 0; for (const [dx, dy] of pass ? [[1, 0], [0, 1]] : [[-1, 0], [0, -1]]) { const nx = x + dx!, ny = y + dy!; if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue; dist[i] = Math.min(dist[i]!, dist[ny * n + nx]! + 1); } }
  // height above the sea, or above the lowest ground where there is no sea, as a share of the land's own range
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < N; i++) if (!sea[i]) { lo = Math.min(lo, height[i]!); hi = Math.max(hi, height[i]!); }
  const base = sea.some(s => s) ? Math.min(lo, seaLevel) : lo, altA = new Float32Array(N); for (let i = 0; i < N; i++) altA[i] = sea[i] ? 0 : Math.max(0, Math.min(1, (height[i]! - base) / Math.max(1e-6, hi - base)));
  const temp = new Float32Array(N), swing = new Float32Array(N);
  for (let i = 0; i < N; i++) { const y = (i / n) | 0, lat = Math.abs(y / n - 0.5) * 2, alt = altA[i]!; temp[i] = Math.max(0, Math.min(1, mean + 0.1 - CLIM.POLE * lat - CLIM.LAPSE * alt)); swing[i] = 0.08 + 0.22 * Math.min(1, dist[i]! / 30); }
  // moisture sweep: tiles in order along the wind
  const order = Array.from({ length: N }, (_, i) => i).sort((a, b) => ((a % n) * dir.x + ((a / n) | 0) * dir.y) - ((b % n) * dir.x + ((b / n) | 0) * dir.y));
  const mo = new Float32Array(N), rain = new Float32Array(N);
  const up = (i: number) => { const x = i % n, y = (i / n) | 0, ux = x - Math.sign(dir.x), uy = y - Math.sign(dir.y); const a = ux >= 0 && ux < n ? y * n + ux : -1, b = uy >= 0 && uy < n ? uy * n + x : -1; return [a, b].filter(k => k >= 0); };
  for (const i of order) {
    const ups = up(i); let m = ups.length ? ups.reduce((s, k) => s + mo[k]!, 0) / ups.length : 0.35, hUp = ups.length ? ups.reduce((s, k) => s + height[k]!, 0) / ups.length : height[i]!;
    if (sea[i]) { m = Math.min(1, m + CLIM.SEA_PICKUP * vol * (0.4 + temp[i]!)); mo[i] = m; continue; }
    const lift = Math.max(0, height[i]! - hUp), p = Math.min(m, m * (CLIM.RAIN_BASE + CLIM.RAIN_LIFT * lift) * (0.5 + temp[i]!));
    rain[i] = p; mo[i] = Math.min(1, m - p + CLIM.LAND_RETURN * (0.3 + temp[i]!) * (0.3 + p * 8));
  }
  const land = Array.from(rain).filter((_, i) => !sea[i]).sort((a, b) => a - b), rmax = Math.max(1e-6, land[Math.floor(land.length * 0.9)] ?? 1e-6), aridity = new Float32Array(N);
  for (let i = 0; i < N; i++) { rain[i] = Math.min(1, rain[i]! / rmax); aridity[i] = sea[i] ? 1 : Math.min(2, rain[i]! / (0.15 + 0.85 * temp[i]!)); }
  return { alt: altA, temp, swing, rain, aridity, windDeg, dir };
}
export interface GroundIn { layer: string; salt: number; collects: boolean }
/** The biome at a tile from its climate and ground. */
export function biomeOf(temp: number, rain: number, aridity: number, alt: number, g: GroundIn, sea: boolean): Biome {
  if (sea) return 'sea';
  if (temp < 0.12) return 'ice';
  if (g.layer === 'ash') return rain > 0.45 ? 'forest' : 'barrens';
  if (g.layer === 'bedrock' || g.layer === 'orogen') return alt > CLIM.TREELINE ? 'alpine' : 'rock';
  if (g.collects && rain > 0.25) return 'wetland';
  if (g.salt > 0.5 && aridity < 0.7) return 'saltflat';
  if (alt > CLIM.TREELINE + 0.1) return 'alpine';
  if (temp < 0.24) return rain > 0.3 ? 'boreal' : 'tundra';
  if (aridity < 0.35) return g.layer === 'sand' || temp > 0.4 ? 'desert' : 'steppe';
  if (aridity < 0.6) return temp > 0.5 ? 'savanna' : 'steppe';
  if (aridity < 0.9) return temp > 0.5 ? 'shrub' : 'grass';
  return temp > 0.58 && rain > 0.55 ? 'rainforest' : temp < 0.34 ? 'boreal' : 'forest';
}
