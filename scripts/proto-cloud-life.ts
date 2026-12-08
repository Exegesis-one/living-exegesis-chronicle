// Prototype: coloured clouds that cross, combine and react. Does a deterministic multi-hue reaction-diffusion field give persistent, replicating, varied structures,
// and how often across seeds? One clear substrate U and three hues V0..V2 (each its own kill rate: how hard it is to keep that colour alive). A hue feeds on U (autocatalytic,
// U + 2V -> 3V), diffuses, is lost at its rate, and drifts slowly into the next hue (colour mixing: heredity with variation).
// bun scripts/proto-cloud-life.ts <firstSeed> <count>
import { hash, rng } from '../src/lib/library';
const N = 96, STEPS = +(process.env.STEPS ?? 6000), CHECK = 500;
const [a, b] = process.argv.slice(2), first = +(a ?? 1), count = +(b ?? 30);
function run(seed: number) {
  const r = rng(hash(`${seed}:cloudlife`));
  // conditions drawn from the seed (feed, per-hue loss, drift, how far the clouds spread); the broad ranges are wider than where replication is known to occur
  const F = 0.015 + 0.05 * r(), k = [0, 1, 2].map(() => 0.045 + 0.03 * r()), mu = 0.0005 * r(), Du = 0.16, Dv = 0.04 + 0.08 * r();
  const U = new Float32Array(N * N).fill(1), V = [0, 1, 2].map(() => new Float32Array(N * N)), U2 = new Float32Array(N * N), V2 = [0, 1, 2].map(() => new Float32Array(N * N));
  for (let s = 0; s < 4; s++) { const cx = Math.floor(r() * (N - 10)) + 5, cy = Math.floor(r() * (N - 10)) + 5, h = Math.floor(r() * 3); for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const i = (cy + y) * N + cx + x; U[i] = 0.5; V[h]![i] = 0.25 + 0.05 * r(); } }
  const idx = (x: number, y: number) => ((y + N) % N) * N + ((x + N) % N);
  const hist: { blobs: number; area: number; hues: number[] }[] = [];
  for (let t = 1; t <= STEPS; t++) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, l = idx(x - 1, y), rr = idx(x + 1, y), up = idx(x, y - 1), dn = idx(x, y + 1);
      const u = U[i]!; let sumV2 = 0; const v = [V[0]![i]!, V[1]![i]!, V[2]![i]!];
      for (let h = 0; h < 3; h++) sumV2 += u * v[h]! * v[h]!;
      U2[i] = u + Du * (U[l]! + U[rr]! + U[up]! + U[dn]! - 4 * u) - sumV2 + F * (1 - u);
      for (let h = 0; h < 3; h++) { const g = V[h]!, vv = v[h]!, lap = g[l]! + g[rr]! + g[up]! + g[dn]! - 4 * vv, prev = v[(h + 2) % 3]!;
        V2[h]![i] = Math.max(0, vv + Dv * lap + u * vv * vv - (F + k[h]!) * vv - mu * vv + mu * prev); }
    }
    U.set(U2); for (let h = 0; h < 3; h++) V[h]!.set(V2[h]!);
    if (t % CHECK === 0) {
      const tot = new Float32Array(N * N), seen = new Uint8Array(N * N); let area = 0; const hue = [0, 0, 0];
      for (let i = 0; i < N * N; i++) { tot[i] = V[0]![i]! + V[1]![i]! + V[2]![i]!; if (tot[i]! > 0.15) { area++; let bh = 0; for (let h = 1; h < 3; h++) if (V[h]![i]! > V[bh]![i]!) bh = h; hue[bh]!++; } }
      let blobs = 0; for (let i = 0; i < N * N; i++) if (tot[i]! > 0.15 && !seen[i]) { blobs++; const st = [i]; seen[i] = 1; while (st.length) { const c = st.pop()!, cx = c % N, cy = (c / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const j = idx(cx + dx, cy + dy); if (!seen[j] && tot[j]! > 0.15) { seen[j] = 1; st.push(j); } } } }
      hist.push({ blobs, area, hues: hue });
    }
  }
  return { seed, F: +F.toFixed(3), k: k.map(x => +x.toFixed(3)), mu: +mu.toFixed(5), hist };
}
const kinds: Record<string, number> = {}; const rows: unknown[] = [];
for (let s = first; s < first + count; s++) {
  const o = run(s), h = o.hist, last = h[h.length - 1]!, early = h[1]!, area0 = N * N;
  const aliveHues = last.hues.filter(x => x > 10).length;
  const verdict = last.area < 20 ? 'died' : last.area > 0.8 * area0 ? 'fills' : last.blobs >= 12 && last.area < 0.5 * area0 ? (last.blobs > early.blobs * 1.5 ? 'replicating spots' : 'many spots') : last.blobs >= 3 ? 'few spots' : 'one body';
  kinds[verdict] = (kinds[verdict] ?? 0) + 1; rows.push({ seed: s, F: o.F, k: o.k, verdict, blobs: h.map(x => x.blobs), area: last.area, aliveHues });
}
console.log(JSON.stringify(rows.slice(0, 8))); console.log(JSON.stringify(kinds));
