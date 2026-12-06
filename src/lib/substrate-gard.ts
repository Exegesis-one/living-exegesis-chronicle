// Substrate layer, rungs 4-5 (docs/substrate-design.md): a compartment that grows from its surroundings and splits, and whether its composition is inherited.
// Graded autocatalysis replication (Segre, Ben-Eli, Lancet 2000), reduced: an assembly of molecule types n_i takes up type i at rate kf*(1 + sum_j B_ij n_j) and loses it at kb*n_i; when its size reaches 2*N0 it splits, the daughter taking each type binomially.
// B is sparse and lognormal. Nothing says any composition is better; attractors, their growth rates and whether daughters stay on their parent's attractor are measured. Pure and deterministic from (seed, params). Not a claim about how Earth did it.
export interface GardParams { types: number; density: number; scale: number; N0: number; kf: number; kb: number }
const rng = (a: number) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(6.2832 * r());
export interface Gard { P: GardParams; B: Float32Array }
export function buildGard(seed: number, P: GardParams): Gard {
  const r = rng(seed), n = P.types, B = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) if (r() < P.density) B[i] = P.scale * Math.exp(0.8 * gauss(r));
  return { P, B };
}
/** One lineage of compartments: returns composition (normalised) and time spent for each split. */
export function lineage(g: Gard, seed: number, splits: number, start?: number[]): { comps: number[][]; times: number[]; end: number[] } {
  const r = rng(seed), { types: n, N0, kf, kb } = g.P, B = g.B, c = new Array(n).fill(0); let N = 0;
  if (start) { for (let i = 0; i < n; i++) c[i] = start[i]!; N = c.reduce((a, b) => a + b, 0); } else for (let k = 0; k < N0; k++) { c[(r() * n) | 0]++; N++; }
  const comps: number[][] = [], times: number[] = [], a = new Array(2 * n).fill(0); let t = 0, last = 0, guard = 0;
  while (comps.length < splits && guard++ < 400000) {
    let tot = 0;
    for (let i = 0; i < n; i++) { let cat = 1; for (let j = 0; j < n; j++) cat += B[i * n + j]! * c[j]! / N0; a[i] = kf * cat; a[n + i] = kb * c[i]!; tot += a[i]! + a[n + i]!; }
    t += -Math.log(r() + 1e-12) / tot; let u = r() * tot, k = 0; while (k < 2 * n - 1 && u > a[k]!) { u -= a[k]!; k++; }
    if (k < n) { c[k]++; N++; } else if (c[k - n]! > 0) { c[k - n]--; N--; }
    if (N >= 2 * N0) { // split: keep one daughter, binomial thinning
      comps.push(c.map(v => v / N)); times.push(t - last); last = t; N = 0; for (let i = 0; i < n; i++) { let d = 0; for (let q = 0; q < c[i]!; q++) if (r() < 0.5) d++; c[i] = d; N += d; } if (N < 4) break; }
  }
  return { comps, times, end: c };
}
export const cosine = (x: number[], y: number[]) => { let d = 0, p = 0, q = 0; for (let i = 0; i < x.length; i++) { d += x[i]! * y[i]!; p += x[i]! ** 2; q += y[i]! ** 2; } return d / Math.sqrt(p * q + 1e-12); };
