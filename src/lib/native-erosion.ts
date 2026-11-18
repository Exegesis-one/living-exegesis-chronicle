// Landscape worn by water over time. Starting from the ground the geology left (heights blended from the cells), the tile
// map is run through many rounds of:
//  - STREAM POWER: where much water collects (flow accumulation) and the ground slopes, the bed is cut down in proportion to
//    both, and softer rock is cut faster than hard, so rivers carve valleys and gorges and the hard rock stands as ridge and
//    cliff;
//  - SLUMP AND CREEP: slopes steeper than the rock can hold (its critical slope rises with hardness) give way and spread
//    downhill, and gentle slopes creep smooth, faster on soft ground, so softer ground rounds off while hard rock keeps its faces;
//  - SEDIMENT: what is cut away is carried along the flow and laid down where it slows (flat low ground, river mouths at
//    the sea), building floodplains and deltas;
//  - UPLIFT: where the crust is being pushed up (ranges, volcanoes) the ground is raised as fast as it is worn.
// Rock hardness comes from each tile's cell (world-canvas.ts substrate); nothing is assigned by name. Rates are engine
// posits. Pure and deterministic.
export const EROS = { steps: 40, K: 0.06, M: 0.5, D: 0.012, DEPOSIT: 0.7, UPLIFT: 0.004, CRIT0: 0.03, CRIT1: 0.14, CLIFF: 0.05 };
export interface Drain { filled: Float32Array; to: Int32Array; order: number[]; acc: Float32Array }
/** Every tile drains: priority-flood from the sea and the edge, then accumulate along steepest descent. */
export function drain(height: Float32Array, sea: Uint8Array, n: number): Drain {
  const N = n * n, filled = Float32Array.from(height), done = new Uint8Array(N), order: number[] = [], heap: number[] = [], to = new Int32Array(N).fill(-1), acc = new Float32Array(N).fill(1);
  const push = (i: number) => { heap.push(i); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (filled[heap[p]!]! <= filled[heap[c]!]!) break; [heap[p], heap[c]] = [heap[c]!, heap[p]!]; c = p; } };
  const pop = () => { const top = heap[0]!, last = heap.pop()!; if (heap.length) { heap[0] = last; let c = 0; for (;;) { let m = c; const l = 2 * c + 1, r = l + 1; if (l < heap.length && filled[heap[l]!]! < filled[heap[m]!]!) m = l; if (r < heap.length && filled[heap[r]!]! < filled[heap[m]!]!) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c]!, heap[m]!]; c = m; } } return top; };
  for (let i = 0; i < N; i++) { const x = i % n, y = (i / n) | 0; if (sea[i] || x === 0 || y === 0 || x === n - 1 || y === n - 1) { done[i] = 1; push(i); } }
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
  while (heap.length) { const i = pop(); order.push(i); const x = i % n, y = (i / n) | 0; for (const [dx, dy] of dirs) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue; const j = ny * n + nx; if (done[j]) continue; done[j] = 1; to[j] = i; filled[j] = Math.max(filled[j]!, filled[i]! + 1e-5); push(j); } }
  for (let k = order.length - 1; k >= 0; k--) { const i = order[k]!; if (to[i]! >= 0) acc[to[i]!]! += acc[i]!; }
  return { filled, to, order, acc };
}
/** `scale` is how many tiles here make one tile of the 96-tile map the rates were set for: slopes are read per coarse tile and flow counts per coarse area, so a finer grid wears the same way, not less. */
export interface ErosionIn { n: number; height: Float32Array; sea: Uint8Array; hardness: Float32Array; uplift: Uint8Array; rain: Float32Array; scale?: number; steps?: number }
export interface Eroded { carved: Float32Array; laid: Float32Array; cliff: Uint8Array; steps: number }
/** Wear `height` in place. Returns what was cut, what was laid down, and where hard rock stands in a face. */
export function erode(c: ErosionIn): Eroded {
  const { n, height, sea, hardness, uplift, rain } = c, S = c.scale ?? 1, steps = c.steps ?? EROS.steps, N = n * n, carved = new Float32Array(N), laid = new Float32Array(N), start = Float32Array.from(height);
  const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
  for (let step = 0; step < steps; step++) {
    const d = drain(height, sea, n), sed = new Float32Array(N), dh = new Float32Array(N);
    // stream power cuts the bed; the cut rock becomes sediment carried downstream
    for (let k = d.order.length - 1; k >= 0; k--) {
      const i = d.order[k]!, j = d.to[i]!; if (sea[i] || j < 0) continue;
      const slope = Math.max(0, height[i]! - height[j]!) * S, soft = 1 - 0.8 * hardness[i]!, cut = Math.min(slope * 0.5, EROS.K * soft * Math.pow(d.acc[i]! / (40 * S * S), EROS.M) * (0.4 + 0.6 * rain[i]!) * slope * 6);
      const cutH = cut / S; dh[i]! -= cutH; carved[i]! += cutH; sed[i]! += cutH;
      // sediment already arriving is laid down where the water slows (little slope) or reaches the sea
      const inflow = sed[i]!, settle = sea[j] ? 1 : Math.max(0, 1 - slope / 0.04);
      if (j >= 0) { const drop = inflow * EROS.DEPOSIT * settle; dh[i]! += drop; laid[i]! += drop; sed[j]! += (inflow - drop); }
    }
    // slump what is steeper than the rock holds; creep the rest smooth
    for (let i = 0; i < N; i++) {
      if (sea[i]) continue; const x = i % n, y = (i / n) | 0, crit = EROS.CRIT0 + EROS.CRIT1 * hardness[i]!, soft = 1 - 0.7 * hardness[i]!;
      // (on a fine grid four neighbours may not each take half the drop, or the ground flips every step: the cap below)
      for (const [ox, oy] of nb) { const nx = x + ox, ny = y + oy; if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue; const j = ny * n + nx, s = (height[i]! - height[j]!) * S; if (s <= 0) continue;
        const move = Math.min((s > crit ? 0.5 * (s - crit) + EROS.D * soft * crit : EROS.D * soft * s) / S, S > 1 ? 0.2 * (height[i]! - height[j]!) : Infinity); if (!sea[j]) { dh[i]! -= move; dh[j]! += move; carved[i]! += move; laid[j]! += move; } else dh[i]! -= move * 0.5; }
    }
    for (let i = 0; i < N; i++) { height[i]! += dh[i]!; if (uplift[i]) height[i]! += EROS.UPLIFT / S; if (!sea[i]) height[i] = Math.max(0, Math.min(1.2, height[i]!)); }
  }
  void start;
  const cliff = new Uint8Array(N);
  for (let i = 0; i < N; i++) { if (sea[i] || hardness[i]! < 0.5) continue; const x = i % n, y = (i / n) | 0; let m = 0; for (const [ox, oy] of nb) { const nx = x + ox, ny = y + oy; if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue; m = Math.max(m, (height[i]! - height[ny * n + nx]!) * S); } if (m > EROS.CLIFF) cliff[i] = 1; }
  return { carved, laid, cliff, steps };
}
