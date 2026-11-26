// A fine picture of the baked tile map for the globe: every tile is many texels. Heights are smoothed between tile centres, coasts, covers and rivers wander
// off the tile grid (a fixed noise warp), forests are speckled, and slopes are lit from the north-west, so the ground reads as land rather than as squares.
// Pure and deterministic from the map alone; it adds no facts to the world, it only draws what the map already says.
export interface TexMap { w: number; h: number; seaLevel: number; covers: string[]; height: number[]; cover: number[]; river: number[]; cliff: number[]; sea: number[]; wet: number[]; temp: number[] }
export interface Texture { w: number; h: number; px: Uint32Array }

const COLOUR: Record<string, [number, number, number]> = { sea: [40, 84, 140], ice: [235, 240, 245], tundra: [150, 160, 140], boreal: [40, 90, 70], forest: [50, 120, 55], grass: [130, 170, 70], steppe: [180, 170, 95], shrub: [150, 140, 80], savanna: [190, 170, 70], rainforest: [15, 90, 40], desert: [220, 195, 130], saltflat: [235, 230, 220], rock: [120, 115, 110], alpine: [190, 190, 200], wetland: [70, 120, 90] };
const TREED = new Set(['forest', 'boreal', 'rainforest']);
const hash = (x: number, y: number, s: number) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (t: number) => t * t * (3 - 2 * t);
const vnoise = (x: number, y: number, s: number) => { const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(x - xi), fy = smooth(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
const fbm = (x: number, y: number, s: number) => vnoise(x, y, s) * 0.6 + vnoise(x * 2.3, y * 2.3, s + 7) * 0.3 + vnoise(x * 5.1, y * 5.1, s + 13) * 0.1;

/** `per` texels to a tile each way. The map wraps in longitude (columns), not in latitude. */
/** `scale` says how many of this map's tiles make one tile of the simulation's map (1 for the coarse map, 4 for the 384 one): noise features, warp and slope light keep their physical size. */
export interface Piece { /** where this map starts in the whole fine map, and whether its columns wrap (only the whole map's do) */ ox: number; oy: number; wrap: boolean; /** the part to draw, in this map's tiles: the rest is apron for slopes */ x0: number; y0: number; w: number; h: number }
export function buildTexture(m: TexMap, per = 8, seed = 1, scale = 1, piece?: Piece): Texture {
  const P = piece ?? { ox: 0, oy: 0, wrap: true, x0: 0, y0: 0, w: m.w, h: m.h }, W = P.w * per, H = P.h * per, px = new Uint32Array(W * H), n = m.w, rows = m.h, col = (x: number) => P.wrap ? ((x % n) + n) % n : Math.max(0, Math.min(n - 1, x));
  const hAt = (u: number, v: number) => { // height smoothed between tile centres
    const fu = u - 0.5, fv = v - 0.5, x0 = Math.floor(fu), y0 = Math.floor(fv), tx = fu - x0, ty = fv - y0, g = (x: number, y: number) => m.height[Math.max(0, Math.min(rows - 1, y)) * n + col(x)]!;
    return g(x0, y0) * (1 - tx) * (1 - ty) + g(x0 + 1, y0) * tx * (1 - ty) + g(x0, y0 + 1) * (1 - tx) * ty + g(x0 + 1, y0 + 1) * tx * ty; };
  const S = scale, eps = Math.max(0.5, S / 4); // S fine tiles to one coarse tile
  for (let py = 0; py < H; py++) for (let pxl = 0; pxl < W; pxl++) {
    const u = P.x0 + (pxl + 0.5) / per, v = P.y0 + (py + 0.5) / per;
    // Where the ground's edges really fall: the tile asked about is the one under a warped position, so coasts and cover boundaries meander.
    const uc = (u + P.ox) / S, vc = (v + P.oy) / S, wu = u + (fbm(uc * 0.8, vc * 0.8, seed) - 0.5) * 1.5 * (S > 1 ? 0.35 : 1) * S, wv = v + (fbm(uc * 0.8 + 31, vc * 0.8 + 17, seed) - 0.5) * 1.5 * (S > 1 ? 0.35 : 1) * S;
    const tx = col(Math.floor(wu)), ty = Math.max(0, Math.min(rows - 1, Math.floor(wv))), idx = ty * n + tx;
    const h = hAt(u, v), sea = !!m.sea[idx], cn = m.covers[m.cover[idx]!] ?? 'rock';
    let c: [number, number, number];
    if (sea) {
      const depth = Math.max(0, Math.min(1, (m.seaLevel - h) * 4)), k = 1 - 0.55 * depth;
      c = [COLOUR['sea']![0] * k * 0.8 + 20 * (1 - depth), COLOUR['sea']![1] * k + 28 * (1 - depth), COLOUR['sea']![2] * (0.7 + 0.3 * k)];
    } else {
      const base = COLOUR[cn] ?? [90, 90, 90], grain = 0.9 + 0.2 * fbm(uc * 6, vc * 6, seed + 3);
      c = [base[0] * grain, base[1] * grain, base[2] * grain];
      if (TREED.has(cn) && hash(Math.floor((u + P.ox) * per * 0.5), Math.floor((v + P.oy) * per * 0.5), seed + 5) < 0.45) { c = [c[0] * 0.62, c[1] * 0.78, c[2] * 0.62]; }
      // Water stays at its actual unwarped drainage cell; decorative noise must
      // never erase river segments or move them onto disconnected land.
      const waterId=Math.max(0,Math.min(rows-1,Math.floor(v)))*n+col(Math.floor(u));
      if (m.river[waterId]) c = [70, 130, 205];
      // Slope light from the north-west.
      const dh = hAt(u - eps, v - eps) - hAt(u + eps, v + eps), steep = Math.abs(hAt(u - eps, v) - hAt(u + eps, v)) + Math.abs(hAt(u, v - eps) - hAt(u, v + eps)), cliff = m.cliff[idx] ? Math.min(0.35, steep / (2 * eps) * 2.2 * S) : 0;
      const lit = Math.max(0.45, Math.min(1.5, 0.95 + dh / (2 * eps) * 3.2 * S - cliff)); c = [c[0] * lit, c[1] * lit, c[2] * lit];
    }
    px[py * W + pxl] = (255 << 24) | (Math.max(0, Math.min(255, c[2] | 0)) << 16) | (Math.max(0, Math.min(255, c[1] | 0)) << 8) | Math.max(0, Math.min(255, c[0] | 0));
  }
  return { w: W, h: H, px };
}
