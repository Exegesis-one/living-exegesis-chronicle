// Terraced ground. Rock lies in beds, hard and soft in turn; water wears the soft beds back faster than the hard, so a hillside
// is left as treads (the flat tops of hard beds) joined by risers (the worn faces of soft ones), and a stream that finds a tread runs level along it and
// falls over the riser. Nothing is placed: the staircase is the ground's own height passed through a monotone map whose steepness follows each tile's rock, so
// drainage still reaches the sea and a bed's riser stands where the height already crosses it. Default off: the baked ground is smooth.
import { hash } from './library';
export const TERRACE = { on: false, /** bed thickness as a share of the land height range */ BED: 0.2, /** width of a riser as a share of its bed (softest rock widest) */ RISE: 0.2, /** how much harder rock keeps its riser narrow (a face) */ HARD: 0.6, /** bend of the beds across the ground, in bed thicknesses */ WARP: 0.45 };
export interface Terraced { risers: number; treads: number; beds: number; face: Uint8Array }
/** Reshape land height in place. Tiles at or under the sea level, and the sea itself, are left as they were. */
export function terrace(height: Float32Array, sea: Uint8Array, hardness: Float32Array, n: number, seaLevel: number, seed: string | number): Terraced {
  let top = seaLevel; for (let i = 0; i < height.length; i++) if (!sea[i] && height[i]! > top) top = height[i]!;
  const span = Math.max(1e-6, top - seaLevel), T0 = TERRACE.BED * span;
  // Beds of uneven thickness, thicker and thinner by turns, counted up from the shore.
  const edge: number[] = [seaLevel]; for (let k = 0; edge[edge.length - 1]! < top + T0 && k < 200; k++) edge.push(edge[edge.length - 1]! + T0 * (0.55 + 0.9 * ((hash(`${seed}:bed:${k}`) % 1000) / 1000)));
  const ph = (t: string) => (hash(`${seed}:warp:${t}`) % 6283) / 1000, a1 = ph('a'), a2 = ph('b'), a3 = ph('c');
  const out = new Float32Array(height.length); out.set(height);
  const lvl = new Set<number>();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i; if (sea[k] || height[k]! <= seaLevel) continue;
    const w = TERRACE.WARP * T0 * 0.5 * (Math.sin(i * 0.083 + a1) + Math.sin(j * 0.061 + a2) + Math.sin((i + j) * 0.047 + a3)) / 1.5, h = height[k]! - w;
    let b = 0; while (b < edge.length - 2 && h >= edge[b + 1]!) b++;
    const lo = edge[b]!, th = edge[b + 1]! - lo, f = Math.max(0, Math.min(1, (h - lo) / th));
    // The riser is a narrow window in the middle of the bed: narrower where the rock is hard.
    const r = Math.max(0.06, TERRACE.RISE * (1.5 - TERRACE.HARD * (hardness[k] ?? 0.4) * 1.5 / 0.9 * 0.9)), a = 0.5 - r / 2, g = f <= a ? 0 : f >= a + r ? 1 : ((f - a) / r) ** 2 * (3 - 2 * ((f - a) / r));
    out[k] = Math.max(seaLevel, lo + th * g + w); if (g === 0) lvl.add(Math.round((lo + w) * 400));
  }
  height.set(out);
  let risers = 0; const mask = new Uint8Array(height.length);
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; if (sea[k]) continue; let d = 0; for (const o of [1, -1, n, -n]) d = Math.max(d, height[k]! - height[k + o]!); if (d > T0 * 0.45) { mask[k] = 1; risers++; } }
  return { risers, treads: lvl.size, beds: edge.length - 1, face: mask };
}
