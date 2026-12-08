// Coloured clouds that react, spread and drift into one another on a world's own ground, run forward from the seed and the IAS. Persistent spots of cloud are where the first
// cells of the tree can be said to start from: each spot has a colour (what it harvests), a size, and a place on the ground (low and wet or high and dry). Default off.
// One clear substrate U and three hues V0..V2. A hue feeds on U (U + 2V -> 3V), spreads, is lost at its own rate, and drifts slowly into the next hue (copying with error).
// The IAS sets the constants (engine posits, each with its reason): the medium how far a cloud spreads and how fast water carries nutrient downhill, the minerals which hue keeps
// best, the energy driver how the feed arrives, decay an extra loss, the inheritance channel how faithfully a hue is copied. Hydraulics: nutrient and cloud run downhill over a
// fractal terrain. Everything is seeded; same seed, same field.
import { hash, rng } from './library';
import type { PlanetaryAffordanceVector as PAV } from './planetary-affordance';

export const CLOUD = { on: false, N: 64, STEPS: 2400, MAX: 6, MIN_AREA: 6, TRIES: 4 };
export interface Founder { /** 0..2: which hue */ hue: number; /** share of the world's cloud, 0..1 */ share: number; /** 0 (low, wet) .. 1 (high, dry) */ ground: number; area: number }
export interface CloudWorld { founders: Founder[]; spots: number; hues: number; died: boolean; splits: number; changed: number; tries?: number }
const cache = new Map<string, CloudWorld>();
function fractal(N: number, seed: string): Float32Array {
  const D = new Float32Array(N * N), r = rng(hash(seed));
  for (const [cells, amp] of [[3, 1], [6, 0.5], [12, 0.25], [24, 0.125]] as const) {
    const g = Array.from({ length: cells * cells }, () => r()), at = (x: number, y: number) => g[(((y % cells) + cells) % cells) * cells + (((x % cells) + cells) % cells)]!;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / N * cells, fy = y / N * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty); D[y * N + x]! += amp * ((at(x0, y0) * (1 - sx) + at(x0 + 1, y0) * sx) * (1 - sy) + (at(x0, y0 + 1) * (1 - sx) + at(x0 + 1, y0 + 1) * sx) * sy); }
  }
  let lo = Infinity, hi = -Infinity; for (const v of D) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < D.length; i++) D[i] = (D[i]! - lo) / (hi - lo); return D;
}
type P = Pick<PAV, 'energyFlux' | 'fluidMedium' | 'mineralPrecipitation' | 'inheritanceChannel' | 'dissipationRate'>;
/** A world's cloud: if the first sparks die out, the same world is sparked again (up to TRIES times, each a seeded stream), as a planet gets many chances at a start. */
export function cloudWorldOf(seed: string | number, pav: P): CloudWorld {
  const key = `${seed}:${CLOUD.N}:${CLOUD.STEPS}:${CLOUD.TRIES}:${pav.energyFlux}:${pav.fluidMedium}:${pav.mineralPrecipitation}:${pav.inheritanceChannel}:${pav.dissipationRate}`, hit = cache.get(key); if (hit) return hit;
  let out!: CloudWorld; for (let a = 0; a < CLOUD.TRIES; a++) { out = runCloud(seed, pav, a); out.tries = a + 1; if (out.founders.length) break; }
  cache.set(key, out); return out;
}
function runCloud(seed: string | number, pav: P, attempt: number): CloudWorld {
  const N = CLOUD.N, idx = (x: number, y: number) => ((y + N) % N) * N + ((x + N) % N), r = rng(hash(`${seed}:cloud:${attempt}`)), Du = 0.16;
  const F = 0.03 + 0.012 * r(), jit = () => 0.003 * (r() - 0.5);
  const Dv = 0.08 * ({ 'aqueous-rapid': 1, 'viscous-hydrocarbon': 0.45, ammoniacal: 0.7, 'vapor-sparse': 1.5 } as Record<string, number>)[pav.fluidMedium]!, hy = 3 * ({ 'aqueous-rapid': 0.8, 'viscous-hydrocarbon': 0.2, ammoniacal: 0.5, 'vapor-sparse': 0.4 } as Record<string, number>)[pav.fluidMedium]!;
  const durable = ({ 'carbon-neutral': -1, 'silica-heavy': 0, 'ferrous-alkaline': 1, 'evaporite-brine': 2 } as Record<string, number>)[pav.mineralPrecipitation]!;
  const k = [0, 1, 2].map(h => 0.062 + jit() - (h === durable ? 0.006 : 0));
  const mu = ({ 'molecular-nucleic': 0.0002, 'mineral-epitaxy': 0.0008, 'hydrological-imprinting': 0.0004, 'symbiotic-inoculation': 0.001 } as Record<string, number>)[pav.inheritanceChannel]!;
  const extra = ({ 'rapid-weathering': 0.004, 'mineralizing-preservation': 0, 'glass-static': 0.001 } as Record<string, number>)[pav.dissipationRate]!;
  const pulse = ({ 'high-periodic': 0.5, 'steady-thermal': 0, 'chaotic-flaring': 1, 'low-geothermal': 0 } as Record<string, number>)[pav.energyFlux]!, T = fractal(N, `${seed}:terrain`), flare = rng(hash(`${seed}:flare`));
  const vent = new Float32Array(N * N); if (pav.energyFlux === 'low-geothermal') for (let s = 0; s < 6; s++) { const c = idx(Math.floor(r() * N), Math.floor(r() * N)); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) vent[idx((c % N) + dx, ((c / N) | 0) + dy)] = 0.02; }
  const U = new Float32Array(N * N).fill(1), V = [0, 1, 2].map(() => new Float32Array(N * N)), U2 = new Float32Array(N * N), V2 = [0, 1, 2].map(() => new Float32Array(N * N));
  for (let s = 0; s < 4; s++) { const cx = Math.floor(r() * (N - 10)) + 5, cy = Math.floor(r() * (N - 10)) + 5, h = Math.floor(r() * 3); for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const i = (cy + y) * N + cx + x; U[i] = 0.5; V[h]![i] = 0.25 + 0.05 * r(); } }
  const flow = (A: Float32Array, i: number, l: number, rr: number, up: number, dn: number) => { let f = 0; for (const j of [l, rr, up, dn]) f += A[j]! * Math.max(0, T[j]! - T[i]!) - A[i]! * Math.max(0, T[i]! - T[j]!); return f; };
  let fl = 1;
  for (let t = 1; t <= CLOUD.STEPS; t++) {
    const Ft = F * (1 + (pulse === 0.5 ? 0.5 * Math.sin(2 * Math.PI * t / 800) : 0)) * (pulse === 1 ? (t % 200 === 0 ? (fl = flare() < 0.5 ? 0.3 : 1.7) : fl) : 1);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, l = idx(x - 1, y), rr = idx(x + 1, y), up = idx(x, y - 1), dn = idx(x, y + 1), u = U[i]!, v0 = V[0]![i]!, v1 = V[1]![i]!, v2 = V[2]![i]!, vs = [v0, v1, v2];
      U2[i] = u + Du * (U[l]! + U[rr]! + U[up]! + U[dn]! - 4 * u) - u * (v0 * v0 + v1 * v1 + v2 * v2) + (Ft + vent[i]!) * (1 - u) + hy * flow(U, i, l, rr, up, dn);
      for (let h = 0; h < 3; h++) { const g = V[h]!, vv = vs[h]!, prev = vs[(h + 2) % 3]!; V2[h]![i] = Math.max(0, vv + Dv * (g[l]! + g[rr]! + g[up]! + g[dn]! - 4 * vv) + u * vv * vv - (Ft + k[h]! + extra) * vv - mu * vv + mu * prev + 0.5 * hy * flow(g, i, l, rr, up, dn)); }
    }
    U.set(U2); for (let h = 0; h < 3; h++) V[h]!.set(V2[h]!);
  }
  // spots: connected stretches of cloud, each with its dominant hue, its size and the mean height of the ground under it
  const tot = new Float32Array(N * N), lab = new Int32Array(N * N).fill(-1), spots: { hue: number; area: number; ground: number }[] = [];
  for (let i = 0; i < N * N; i++) tot[i] = V[0]![i]! + V[1]![i]! + V[2]![i]!;
  for (let i = 0; i < N * N; i++) if (tot[i]! > 0.15 && lab[i] === -1) { const st = [i], sum = [0, 0, 0]; let area = 0, g = 0; lab[i] = spots.length; while (st.length) { const c = st.pop()!, cx = c % N, cy = (c / N) | 0; area++; g += T[c]!; for (let h = 0; h < 3; h++) sum[h]! += V[h]![c]!; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const j = idx(cx + dx, cy + dy); if (lab[j] === -1 && tot[j]! > 0.15) { lab[j] = spots.length; st.push(j); } } } spots.push({ hue: sum[1]! > sum[0]! ? (sum[2]! > sum[1]! ? 2 : 1) : (sum[2]! > sum[0]! ? 2 : 0), area, ground: g / area }); }
  const kept = spots.filter(s => s.area >= CLOUD.MIN_AREA).sort((a, b) => b.area - a.area).slice(0, CLOUD.MAX), all = kept.reduce((a, s) => a + s.area, 0) || 1;
  const out: CloudWorld = { founders: kept.map(s => ({ hue: s.hue, share: s.area / all, ground: s.ground, area: s.area })), spots: spots.length, hues: new Set(kept.map(s => s.hue)).size, died: spots.length === 0, splits: 0, changed: 0 };
  return out;
}
