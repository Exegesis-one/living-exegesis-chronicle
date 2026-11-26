// Hull physics (engine posits; read by native-technique.ts when TECH is on). A boat is not a score: it is a body with a mass, a displacement,
// a waterline, a centre of weight and a skin that may let water in. What a crossing asks (how rough, how far, how much carried) is read from the map
// (legWater) and asked of that body, and the ways it fails are the physical ones:
//  - sink   the hull and its load outweigh what its volume can float (or the bundle has soaked heavy over the hours);
//  - capsize its restoring moment (width over draught, against how high the weight sits) falls short of what the waves heel it by;
//  - fill   water comes in at the seams (the less sealed, the more) and over the side (the lower the freeboard against the wave, the more) faster than it is bailed.
// Methods differ in what they are made of, not in how good they are: a bundle cannot fill but soaks; a raft is wide and wet; a dugout has no seams but is narrow;
// a skin boat is light and leaks at its stitches; a plank boat is strong and leaks at its seams until they are sealed. Nothing here says which wins where.
export interface HullM { solid: number; wall: number; seam: number; soak: number; bmax?: number; lmax: number; dp0: number; dpk: number; speed: number; cg: number; cb: number }
export const HULL: Record<string, HullM> = {
  bundle: { lmax: 7, solid: 0.55, wall: 0, seam: 0, soak: 0.7, dp0: 0.18, dpk: 0.3, speed: 0.7, cg: 0.5, cb: 0.75 },
  raft: { lmax: 8, solid: 0.5, wall: 0, seam: 0, soak: 0.12, dp0: 0.12, dpk: 0.3, speed: 0.55, cg: 0.5, cb: 0.8 },
  hollow: { lmax: 6, solid: 0, wall: 0.045, seam: 0.04, soak: 0, bmax: 0.95, dp0: 0.22, dpk: 0.3, speed: 1, cg: 0.4, cb: 0.6 },
  skin: { lmax: 8, solid: 0, wall: 0.007, seam: 0.5, soak: 0.15, dp0: 0.2, dpk: 0.45, speed: 1.05, cg: 0.45, cb: 0.62 },
  plank: { lmax: 10, solid: 0, wall: 0.025, seam: 0.7, soak: 0, dp0: 0.2, dpk: 0.5, speed: 1.1, cg: 0.4, cb: 0.62 },
};
/** Density relative to water. */
export const RHO: Record<string, number> = { wood: 0.6, reed: 0.18, fibre: 0.25, hide: 0.85, thatch: 0.2 };
export interface Hull { L: number; B: number; Dp: number; mass: number; load: number; draught: number; free: number; GM: number; need: number; speed: number; hours: number; km: number; qSeam: number; qWave: number; pSink: number; pCap: number; pFill: number; seamShare: number; wash: number }
const c01 = (x: number) => Math.max(0, Math.min(1, x));
/** The body a way of making makes, put to a crossing of the given wildness (`rough`), length (`haul`). */
export function hullOf(material: string, method: string, F: (k: string) => number, pr: { rough?: number; haul?: number; pitch?: number }): Hull | undefined {
  const H = HULL[method]; if (!H) return undefined; const rho = 1000 * (RHO[material] ?? 0.6), hs = 0.1 + 1.4 * (pr.rough ?? 0), km = 0.5 + 10 * (pr.haul ?? 0.3), load = 60 + 400 * (pr.haul ?? 0.3);
  const L = 2 + (H.lmax - 2) * F('length'); let B = L * (0.06 + 0.34 * F('beam')); if (H.bmax) B = Math.min(B, H.bmax); const Dp = H.dp0 + H.dpk * F('freeboard');
  const mass = rho * L * (B * Dp * H.solid + (B + 2 * Dp) * H.wall), speed = (1.5 + 1.1 * Math.sqrt(L) * (1 - Math.min(0.8, 2.2 * B / L))) * H.speed, hours = km / speed;
  const heavy = mass * (1 + H.soak * hours / (hours + 6)), draught = (heavy + load) / (1000 * L * B * H.cb), free = Dp - draught;
  if (free <= 0.01) return { L, B, Dp, mass, load, draught, free, GM: -1, need: 1, speed, hours, km, qSeam: 0, qWave: 0, pSink: 1, pCap: 0, pFill: 0, seamShare: 0, wash: 0 };
  const seal = F('seal') * (0.3 + 0.7 * (pr.pitch ?? 1)), KG = (mass * H.cg * Dp + load * (0.5 * Dp + 0.22)) / (mass + load), GM = 0.7 * B * B / (12 * draught) + 0.5 * draught - KG, need = 0.05 + 0.35 * hs, expo = 0.4 + 0.6 * Math.min(1, hours / 2);
  const slope = Math.PI * hs / (8 * hs + 3), roll = slope * (1 + 0.15 / Math.max(0.02, GM)), lim = Math.atan(free / (B / 2)), pCap = c01(Math.max(1 - GM / need, (roll - 0.5) / 0.5)) * expo, ride = c01(L / (3 + 6 * hs)), s = Math.max(c01((0.55 * hs * (1.2 - 0.5 * ride) - free) / (0.4 * hs + 0.15)), c01((roll - lim) / (0.5 * lim + 0.05)));
  const area = L * (B + 2 * Dp), qSeam = 0.6 * H.seam * (1 - 0.9 * seal) * area / 6, qWave = s * 2 * (L * B / 6);
  let pFill = 0, wash = 0; if (H.solid) wash = s * 0.5; else { const reserve = L * B * free * 0.55, net = Math.max(0, (qSeam + qWave - 0.25) * hours); pFill = c01(net / (reserve + 0.05)); }
  return { L, B, Dp, mass, load, draught, free, GM, need, speed, hours, km, qSeam, qWave, pSink: 0, pCap, pFill, seamShare: qSeam / Math.max(1e-6, qSeam + qWave), wash };
}
/** The failure that would most likely befall her on this crossing, if any does. */
export function failureOf(h: Hull, r: number): 'sank' | 'capsized' | 'leaked' | 'swamped' | undefined {
  if (h.pSink >= 1) return 'sank'; const tot = h.pCap + h.pFill * (1 - h.pCap); if (r > tot) return undefined;
  return h.pCap >= h.pFill ? 'capsized' : h.seamShare > 0.5 ? 'leaked' : 'swamped';
}
