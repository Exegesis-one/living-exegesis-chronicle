import { describe, expect, it } from 'bun:test';
import { erode, drain } from '../lib/native-erosion';

// A ramp falling to a sea along the south edge, half soft rock and half hard.
const n = 32, N = n * n;
const ramp = () => { const h = new Float32Array(N), sea = new Uint8Array(N), hard = new Float32Array(N), up = new Uint8Array(N), rain = new Float32Array(N).fill(0.8);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; h[i] = y >= n - 3 ? 0 : 0.8 * (1 - y / n) + 0.02 * Math.sin(x * 1.7); sea[i] = y >= n - 3 ? 1 : 0; hard[i] = x < n / 2 ? 0.85 : 0.1; }
  return { n, height: h, sea, hardness: hard, uplift: up, rain }; };
describe('erosion', () => {
  it('lets every tile drain to the sea or edge', () => { const g = ramp(), d = drain(g.height, g.sea, n); for (let i = 0; i < N; i++) expect(d.acc[i]).toBeGreaterThanOrEqual(1); });
  it('cuts soft rock more than hard, and lays silt low down', () => {
    const g = ramp(), r = erode(g); let soft = 0, hardCut = 0, laidLow = 0, laidHigh = 0;
    for (let y = 0; y < n - 3; y++) for (let x = 0; x < n; x++) { const i = y * n + x; if (x < n / 2) hardCut += r.carved[i]!; else soft += r.carved[i]!; if (y > n * 0.6) laidLow += r.laid[i]!; else if (y < n * 0.3) laidHigh += r.laid[i]!; }
    expect(soft).toBeGreaterThan(hardCut); expect(laidLow).toBeGreaterThan(laidHigh);
  });
  it('is deterministic and keeps hard rock standing higher than soft', () => {
    const a = ramp(), b = ramp(); erode(a); erode(b); expect(Array.from(a.height)).toEqual(Array.from(b.height));
    let hi = 0, lo = 0, k = 0; for (let y = 4; y < n / 2; y++) { for (let x = 0; x < n; x++) { const i = y * n + x; if (x < n / 2) hi += a.height[i]!; else lo += a.height[i]!; } k++; }
    expect(hi).toBeGreaterThan(lo);
  });
});
