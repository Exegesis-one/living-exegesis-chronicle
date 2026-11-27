// One territory of the world at human scale, made when you go and look at it. It is generated from the world's own coarse map and the seed alone, so it is the same
// every time and nothing is stored:
//  - the coarse ground (already eroded, with its rock) is the shape of the land and the boundary of this patch;
//  - relief finer than the coarse tile is added by rock: hard and uplifted rock is steep, soft rock gentle;
//  - whole-domain erosion wears the ground before the view is cropped;
//  - net rainfall gathers along one drainage graph; hard rock retains faces;
//  - cover is read from the coarse climate, adjusted for each tile's own height, by the same biome rule as everywhere else.
// Every view samples one whole-world watershed. Cropping never creates an outlet or reruns erosion.
import { CLIM, biomeOf, BIOMES } from './native-climate';
import { drain, erode, runoffSources, riverMask, type Drain } from './native-erosion';

export interface CoarseIn { w: number; h: number; seaLevel: number; covers: readonly string[]; layers: readonly string[]; height: ArrayLike<number>; cover: ArrayLike<number>; river: ArrayLike<number>; cliff: ArrayLike<number>; strata: ArrayLike<number>; sea: ArrayLike<number>; temp: ArrayLike<number>; rain: ArrayLike<number> }
export interface Territory { n: number; span: number; S: number; x0: number; y0: number; seaLevel: number; height: Float32Array; sea: Uint8Array; river: Uint8Array; cliff: Uint8Array; cover: Uint8Array; covers: readonly string[]; /** Height of the water's surface where there is water (sea, river, pool), NaN where there is none; its depth is this less the ground. */ water: Float32Array; /** Physical substrate index for rock expression; optional for legacy fixtures. */ strata?: Uint8Array; layers?: readonly string[] }

const HARD: Record<string, number> = { bedrock: 0.85, orogen: 0.9, ash: 0.3, gravel: 0.35, sand: 0.25, clay: 0.4, soil: 0.45 };
const hash = (x: number, y: number, s: number) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x: number, y: number, s: number) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };

/** One unit of height is this many fine tiles (territory-gl.ts ZV): a channel is cut a few tiles deep, so its depth is given here in height. */
const ZVH = 34;
/** Rivers are cut into the ground, not painted on it. A river's size is the water that has gathered to it (its drainage), and that sets how wide and how deep the channel is; the water stands a little below the banks,
 *  smoothed along the river so it does not step up and down, and fills every tile beside it that the channel took below that level. The sea is water at sea level. */
export function carveRivers(height: Float32Array, river: Uint8Array, sea: Uint8Array, d: Drain, water: Float32Array, n: number, seaLevel: number) {
  const N=n*n, orig=Float32Array.from(height), surface=new Float32Array(N).fill(NaN);
  // Flood order is downstream first. Raise upstream surfaces, never a downstream
  // surface, so tributaries meet without uphill steps or disconnected averages.
  for(const k of d.order) {
    if(sea[k]) {surface[k]=seaLevel;water[k]=seaLevel;continue;}
    if(!river[k]) continue;
    const next=d.to[k]??-1, down=next>=0?surface[next]:NaN;
    const size=Math.min(1,Math.sqrt((d.acc[k]??0)/(.05*N)));
    surface[k]=Math.max((orig[k]??0)-(.18+.4*size)/ZVH,Number.isFinite(down)?(down??0): -Infinity);
  }
  const lowest=Float32Array.from(height);
  for(let k=0;k<N;k++) {
    if(!river[k]) continue;
    const size=Math.min(1,Math.sqrt((d.acc[k]??0)/(.05*N))), radius=1.2+1.8*size, r=Math.ceil(radius), level=surface[k]??NaN;
    const x=k%n,y=Math.floor(k/n);
    for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++) {
      const nx=x+u,ny=y+v;if(nx<0||ny<0||nx>=n||ny>=n)continue;
      const q=ny*n+nx;if(sea[q])continue;const t=Math.hypot(u,v)/radius;if(t>=1)continue;
      const cut=level-(.3+.9*size)/ZVH*(1-t*t);
      if(cut<(lowest[q]??Infinity)) {lowest[q]=cut;water[q]=level;}
    }
  }
  height.set(lowest);
  // Depressions store only what the supplied runoff can fill. No lake is
  // invented at a named wet tile. Full spill storage is a bounded replay posit.
  for(let k=0;k<N;k++) {
    if(sea[k]) {water[k]=seaLevel;continue;}
    const depth=(d.filled[k]??0)-(orig[k]??0);
    if(depth>.004 && (d.acc[k]??0)*.0002>=depth && !Number.isFinite(water[k])) water[k]=d.filled[k]??NaN;
  }
}

/** `cx, cy` is the coarse tile at the centre; `span` coarse tiles across; `n` fine tiles across. */
function buildWatershed(c: CoarseIn, seed: number, cx: number, cy: number, o: { n?: number; span?: number; steps?: number } = {}): Territory {
  const n = o.n ?? 192, span = o.span ?? 3, S = n / span, N = n * n, W = c.w, H = c.h, x0 = cx + 0.5 - span / 2, y0 = cy + 0.5 - span / 2;
  const clampX = (x: number) => Math.max(0, Math.min(W - 1, x)), clampY = (y: number) => Math.max(0, Math.min(H - 1, y));
  const at = (a: ArrayLike<number>, X: number, Y: number) => { const fu = X - 0.5, fv = Y - 0.5, xa = Math.floor(fu), ya = Math.floor(fv), tx = fu - xa, ty = fv - ya, g = (x: number, y: number) => (a[clampY(y) * W + clampX(x)] ?? 0); return g(xa, ya) * (1 - tx) * (1 - ty) + g(xa + 1, ya) * tx * (1 - ty) + g(xa, ya + 1) * (1 - tx) * ty + g(xa + 1, ya + 1) * tx * ty; };
  const near = (a: ArrayLike<number>, X: number, Y: number) => (a[clampY(Math.floor(Y)) * W + clampX(Math.floor(X))] ?? 0);
  const hardC = new Float32Array(W * H), liftC = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { const l = c.layers[(c.strata[i] ?? 0)] ?? 'soil'; hardC[i] = Math.min(0.95, (HARD[l] ?? 0.4) + (c.cliff[i] ? 0.08 : 0)); liftC[i] = l === 'orogen' ? 1 : 0; }
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < W * H; i++) if (!c.sea[i]) { lo = Math.min(lo, (c.height[i] ?? 0)); hi = Math.max(hi, (c.height[i] ?? 0)); } const base = Math.min(lo, c.seaLevel);
  const height = new Float32Array(N), sea = new Uint8Array(N), hard = new Float32Array(N), upl = new Uint8Array(N), rainA = new Float32Array(N);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const X = x0 + (i + 0.5) / S, Y = y0 + (j + 0.5) / S, k = j * n + i, isSea = at(c.sea, X, Y) > 0.5, hd = at(hardC, X, Y), lift = near(liftC, X, Y);
    // octaves from one coarse tile down to about three fine tiles, each half the height of the last; ridged on hard rock
    let sum = 0, a = 1, f = 0.9; const ridge = 0.3 + 0.7 * hd; for (let q = 0; q < 8 && f <= S / 3; q++) { const nn = vn(X * f, Y * f, seed + q * 101), r = 1 - Math.abs(2 * nn - 1); sum += a * ((1 - ridge) * (nn - 0.5) * 2 + ridge * (r - 0.5) * 2); a *= 0.52; f *= 2.1; }
    const amp = (0.012 + 0.04 * hd + 0.05 * lift) * (isSea ? 0.25 : 1), h0 = at(c.height, X, Y) + amp * sum * 0.9;
    sea[k] = isSea ? 1 : 0; height[k] = isSea ? Math.min(h0, c.seaLevel - 0.003) : Math.max(h0, c.seaLevel + 0.003); hard[k] = hd; upl[k] = lift; rainA[k] = Math.max(0, at(c.rain, X, Y));
  }
  const eroded = erode({ n, height, sea, hardness: hard, uplift: upl, rain: rainA, scale: Math.sqrt(S), steps: o.steps ?? 48 });
  const dr = drain(height, sea, n, runoffSources(rainA, hard));
  const river = riverMask(dr, sea, .0015*N), cover = new Uint8Array(N), water = new Float32Array(N).fill(NaN), strata = new Uint8Array(N);
  carveRivers(height, river, sea, dr, water, n, c.seaLevel);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, X = x0 + (i + 0.5) / S, Y = y0 + (j + 0.5) / S;
    const alt = sea[k] ? 0 : Math.max(0, Math.min(1, ((height[k] ?? 0) - base) / Math.max(1e-6, hi - base))), alt0 = Math.max(0, Math.min(1, (at(c.height, X, Y) - base) / Math.max(1e-6, hi - base)));
    const temp = Math.max(0, Math.min(1, at(c.temp, X, Y) - CLIM.LAPSE * (alt - alt0))), rain = at(c.rain, X, Y), aridity = sea[k] ? 1 : Math.min(2, rain / (0.15 + 0.85 * temp));
    strata[k] = near(c.strata, X, Y);
    const layer = c.layers[strata[k] ?? 0] ?? 'soil', collects = river[k] === 1 || ((dr.filled[k] ?? 0) - (height[k] ?? 0) > 0.004), salt = 0.2 * (1 - rain) * (1 - (height[k] ?? 0));
    cover[k] = BIOMES.indexOf(biomeOf(temp, rain, aridity, alt, { layer: river[k] ? 'gravel' : layer, salt, collects }, !!sea[k]));
  }
  return { n, span, S, x0, y0, seaLevel: c.seaLevel, height, sea, river, cliff: eroded.cliff, cover, covers: BIOMES, water, strata, layers: c.layers };
}

// Whole-domain erosion is bounded independently of the camera and cached by
// immutable input heights. No saved world biology or site coordinates change.
const watersheds = new WeakMap<object, Map<string,Territory>>();
const wsKey = (seed: number, steps = 12) => `${seed}:${steps}`;
/** The whole-world watershed every crop is cut from: the costly part of a territory. Made once per coarse map (or taken from the baked view pack, see view-pack.ts). */
export function watershedOf(c: CoarseIn, seed: number, steps = 12): Territory {
  const size = Math.min(384, Math.max(96, c.w * 4)); let cache = watersheds.get(c.height); if (!cache) { cache = new Map(); watersheds.set(c.height, cache); }
  let whole = cache.get(wsKey(seed, steps)); if (!whole) { whole = buildWatershed(c, seed, (c.w - 1) / 2, (c.h - 1) / 2, { n: size, span: c.w, steps }); cache.set(wsKey(seed, steps), whole); }
  return whole;
}
/** Hand territoryOf a watershed that was baked ahead, so no crop ever builds it. */
export function seedWatershed(c: CoarseIn, seed: number, whole: Territory, steps = 12) { let cache = watersheds.get(c.height); if (!cache) { cache = new Map(); watersheds.set(c.height, cache); } cache.set(wsKey(seed, steps), whole); }
export function territoryOf(c: CoarseIn, seed: number, cx: number, cy: number, o: { n?: number; span?: number; steps?: number } = {}): Territory {
  const size=Math.min(384,Math.max(96,c.w*4)), whole=watershedOf(c,seed,o.steps??12);
  const n=o.n??192,span=o.span??3,S=n/span,x0=cx+.5-span/2,y0=cy+.5-span/2,N=n*n;
  const height=new Float32Array(N),water=new Float32Array(N).fill(NaN),sea=new Uint8Array(N),river=new Uint8Array(N),cliff=new Uint8Array(N),cover=new Uint8Array(N),strata=new Uint8Array(N);
  const sample=(a:ArrayLike<number>,x:number,y:number)=>{
    const ix=Math.floor(x),iy=Math.floor(y),tx=x-ix,ty=y-iy;
    const g=(u:number,v:number)=>a[Math.max(0,Math.min(size-1,v))*size+Math.max(0,Math.min(size-1,u))]??0;
    return g(ix,iy)*(1-tx)*(1-ty)+g(ix+1,iy)*tx*(1-ty)+g(ix,iy+1)*(1-tx)*ty+g(ix+1,iy+1)*tx*ty;
  };
  // NaN-aware water interpolation keeps continuous depth/shorelines without
  // replacing a dry corner by a spurious water plane.
  for(let j=0;j<n;j++)for(let i=0;i<n;i++) {
    const k=j*n+i,X=x0+(i+.5)/S,Y=y0+(j+.5)/S,u=X*whole.S-.5,v=Y*whole.S-.5;
    const id=Math.max(0,Math.min(size-1,Math.round(v)))*size+Math.max(0,Math.min(size-1,Math.round(u)));
    sea[k]=whole.sea[id]??0;river[k]=whole.river[id]??0;cliff[k]=whole.cliff[id]??0;cover[k]=whole.cover[id]??0;strata[k]=whole.strata?.[id]??0;
    let wetWeight=0,level=0;const ix=Math.floor(u),iy=Math.floor(v),tx=u-ix,ty=v-iy;
    for(const [dx,dy,w] of [[0,0,(1-tx)*(1-ty)],[1,0,tx*(1-ty)],[0,1,(1-tx)*ty],[1,1,tx*ty]]) {
      const q=Math.max(0,Math.min(size-1,iy+(dy??0)))*size+Math.max(0,Math.min(size-1,ix+(dx??0))),l=whole.water[q];
      if(l!==undefined&&Number.isFinite(l)){wetWeight+=w??0;level+=l*(w??0);}
    }
    const base=sample(whole.height,u,v), hd=HARD[c.layers[strata[k]??0]??'soil']??.4;
    // Finer exposed-rock relief is a single world-coordinate field. It vanishes
    // at wet banks so it cannot break a channel or alter the catchment network.
    const relief=(vn(X*18,Y*18,seed+709)-.5)*.007*hd*(1-wetWeight);
    height[k]=base+relief;
    if(wetWeight>.05 && level/wetWeight>height[k])water[k]=level/wetWeight;
  }
  return {n,span,S,x0,y0,seaLevel:c.seaLevel,height,sea,river,cliff,cover,covers:whole.covers,water,strata,layers:c.layers};
}
