// Coloured clouds laid over the IAS, with and without a dark-matter analogue. MODE=base (seed-drawn conditions only), ias (the IAS sets the constants), dm (ias + a hidden mass field).
// Dark-matter analogue: a fixed fractal field D that nothing reacts with and nothing sees; it only draws visible cloud toward its high places (gravity-like drift, conservative), so it
// shapes where structure gathers without being part of the chemistry.
// bun scripts/proto-cloud-ias.ts <firstSeed> <count>   env: MODE, STEPS
import { hash, rng } from '../src/lib/library';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { planetaryAffordanceOf } from '../src/lib/planetary-affordance';
const N = 96, STEPS = +(process.env.STEPS ?? 4000), CHECK = 500, MODE = process.env.MODE ?? 'base';
const [a, b] = process.argv.slice(2), first = +(a ?? 1), count = +(b ?? 30);
const idx = (x: number, y: number) => ((y + N) % N) * N + ((x + N) % N);
/** A fixed fractal field: a few octaves of seeded smooth noise, 0..1. */
function fractal(seed: number, salt = 'dark'): Float32Array {
  const D = new Float32Array(N * N), r = rng(hash(`${seed}:${salt}`));
  for (const [cells, amp] of [[3, 1], [6, 0.5], [12, 0.25], [24, 0.125]] as const) {
    const g = Array.from({ length: cells * cells }, () => r()); const at = (x: number, y: number) => g[((y % cells) + cells) % cells * cells + ((x % cells) + cells) % cells]!;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / N * cells, fy = y / N * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty); D[y * N + x]! += amp * ((at(x0, y0) * (1 - sx) + at(x0 + 1, y0) * sx) * (1 - sy) + (at(x0, y0 + 1) * (1 - sx) + at(x0 + 1, y0 + 1) * sx) * sy); }
  }
  let lo = Infinity, hi = -Infinity; for (const v of D) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < D.length; i++) D[i] = (D[i]! - lo) / (hi - lo); return D;
}
function run(seed: number) {
  const r = rng(hash(`${seed}:cloudlife`)), pav = planetaryAffordanceOf({ ...emptyAmnesiac(), worldSeed: seed } as never);
  let F = 0.015 + 0.05 * r(), k = [0, 1, 2].map(() => 0.045 + 0.03 * r()), mu = 0.0005 * r(), Dv = 0.04 + 0.08 * r(); const Du = 0.16; let pulse = 0, vents = false, dark = 0, extra = 0;
  if (MODE !== 'base') {
    // IAS constants, each a posit with its reason: the medium sets how far a cloud spreads, the minerals which hue keeps best, the energy driver how the feed arrives, the decay rate how fast any colour is lost, the inheritance channel how faithfully a hue is copied.
    F = 0.03 + 0.012 * r(); const jitter = () => 0.003 * (r() - 0.5);
    Dv = 0.08 * ({ 'aqueous-rapid': 1, 'viscous-hydrocarbon': 0.45, ammoniacal: 0.7, 'vapor-sparse': 1.5 } as Record<string, number>)[pav.fluidMedium]!;
    const durable = ({ 'carbon-neutral': -1, 'silica-heavy': 0, 'ferrous-alkaline': 1, 'evaporite-brine': 2 } as Record<string, number>)[pav.mineralPrecipitation]!;
    k = [0, 1, 2].map(h => 0.062 + jitter() - (h === durable ? 0.006 : 0));
    mu = ({ 'molecular-nucleic': 0.0002, 'mineral-epitaxy': 0.0008, 'hydrological-imprinting': 0.0004, 'symbiotic-inoculation': 0.001 } as Record<string, number>)[pav.inheritanceChannel]!;
    extra = ({ 'rapid-weathering': 0.004, 'mineralizing-preservation': 0, 'glass-static': 0.001 } as Record<string, number>)[pav.dissipationRate]!;
    pulse = ({ 'high-periodic': 0.5, 'steady-thermal': 0, 'chaotic-flaring': 1, 'low-geothermal': 0 } as Record<string, number>)[pav.energyFlux]!; vents = pav.energyFlux === 'low-geothermal';
    if (MODE.startsWith('dm')) dark = (MODE === 'dm' ? 1 : 2.5) * ({ 'thin-gaseous': 0.2, 'dense-supercritical': 1, 'shallow-marine': 0.6, 'deep-abyssal': 0.8 } as Record<string, number>)[pav.fluidDensity]! * 0.5;
  }
  const D = MODE.startsWith('dm') ? fractal(seed) : undefined, D0 = D ? Float32Array.from(D) : undefined, P = new Float32Array(N * N), LAM = MODE === 'dm3' ? 1.5 : 0;
  // Overlays (OVER=h,n): hydraulics (gravity-driven flow of nutrient and cloud down a fractal terrain; the medium sets how fast) and nuclear (patchy radioactive ore: decay heat feeds energy, radiation kills and raises copying error, all fading with a half-life drawn from the seed).
  const OV = new Set((process.env.OVER ?? '').split(',')), T = OV.has('h') ? fractal(seed, 'terrain') : undefined, hy = 3 * ({ 'aqueous-rapid': 0.8, 'viscous-hydrocarbon': 0.2, ammoniacal: 0.5, 'vapor-sparse': 0.4 } as Record<string, number>)[pav.fluidMedium]!;
  const R0 = OV.has('n') ? Float32Array.from(fractal(seed, 'ore'), f => Math.max(0, (f - 0.7) / 0.3)) : undefined, tau = 800 * Math.exp(3.5 * r());
  const ventAt = vents ? Array.from({ length: 6 }, () => idx(Math.floor(r() * N), Math.floor(r() * N))) : [];
  const U = new Float32Array(N * N).fill(1), V = [0, 1, 2].map(() => new Float32Array(N * N)), U2 = new Float32Array(N * N), V2 = [0, 1, 2].map(() => new Float32Array(N * N)), vent = new Float32Array(N * N);
  for (const i of ventAt) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) vent[idx((i % N) + dx, ((i / N) | 0) + dy)] = 0.02;
  for (let s = 0; s < 4; s++) { const cx = Math.floor(r() * (N - 10)) + 5, cy = Math.floor(r() * (N - 10)) + 5, h = Math.floor(r() * 3); for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const i = (cy + y) * N + cx + x; U[i] = 0.5; V[h]![i] = 0.25 + 0.05 * r(); } }
  let prevLab: Int32Array | undefined, prevHue: number[] = []; const H = { splits: 0, same: 0, diff: 0 }; const D2 = new Float32Array(N * N); const hist: { blobs: number; area: number; hues: number[]; halo: number }[] = [], flare = rng(hash(`${seed}:flare`)); let fl = 1;
  for (let t = 1; t <= STEPS; t++) {
    if (MODE === 'dm2' && D && t % 10 === 0) { for (let i = 0; i < N * N; i++) { const l = D[idx(i % N - 1, (i / N) | 0)]!, rr = D[idx(i % N + 1, (i / N) | 0)]!, u2 = D[idx(i % N, ((i / N) | 0) - 1)]!, d2 = D[idx(i % N, ((i / N) | 0) + 1)]!, tot = V[0]![i]! + V[1]![i]! + V[2]![i]!; D2[i] = Math.min(1, Math.max(0, D[i]! + 0.02 * (l + rr + u2 + d2 - 4 * D[i]!) * 0 + 0.004 * (tot - 0.1) + 0.001 * (D[i]! - 0.5) * (1 - Math.abs(D[i]! - 0.5)) )); } D.set(D2); }
    const decay = Math.exp(-t / tau), flow = (A: Float32Array, Tt: Float32Array, i: number, l: number, rr: number, up: number, dn: number) => { let f = 0; for (const j of [l, rr, up, dn]) f += A[j]! * Math.max(0, Tt[j]! - Tt[i]!) - A[i]! * Math.max(0, Tt[i]! - Tt[j]!); return f; };
    const Ft = F * (1 + (pulse === 0.5 ? 0.5 * Math.sin(2 * Math.PI * t / 800) : 0)) * (pulse === 1 ? (t % 200 === 0 ? (fl = flare() < 0.5 ? 0.3 : 1.7) : fl) : 1);
    if (D) for (let i = 0; i < N * N; i++) { let c = 0; if (LAM) { const x = i % N, y = (i / N) | 0; c = (V[0]![i]! + V[1]![i]! + V[2]![i]! + V[0]![idx(x + 1, y)]! + V[1]![idx(x + 1, y)]! + V[2]![idx(x + 1, y)]! + V[0]![idx(x - 1, y)]! + V[1]![idx(x - 1, y)]! + V[2]![idx(x - 1, y)]! + V[0]![idx(x, y + 1)]! + V[1]![idx(x, y + 1)]! + V[2]![idx(x, y + 1)]! + V[0]![idx(x, y - 1)]! + V[1]![idx(x, y - 1)]! + V[2]![idx(x, y - 1)]!) / 5; } P[i] = D[i]! + LAM * c; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, rc = R0 ? R0[i]! * decay : 0, l = idx(x - 1, y), rr = idx(x + 1, y), up = idx(x, y - 1), dn = idx(x, y + 1), u = U[i]!, v = [V[0]![i]!, V[1]![i]!, V[2]![i]!]; let s2 = 0; for (let h = 0; h < 3; h++) s2 += u * v[h]! * v[h]!;
      U2[i] = u + Du * (U[l]! + U[rr]! + U[up]! + U[dn]! - 4 * u) - s2 + (Ft + vent[i]! + (MODE === 'dm2' && D ? 0.01 * (D[i]! - 0.5) : 0) + 0.012 * rc) * (1 - u) + (T ? hy * flow(U, T, i, l, rr, up, dn) : 0);
      for (let h = 0; h < 3; h++) { const g = V[h]!, vv = v[h]!, prev = v[(h + 2) % 3]!; let nv = vv + Dv * (g[l]! + g[rr]! + g[up]! + g[dn]! - 4 * vv) + u * vv * vv - (Ft + k[h]! + extra + 0.006 * rc) * vv - (mu + 0.004 * rc) * vv + (mu + 0.004 * rc) * prev + (T ? 0.5 * hy * flow(g, T, i, l, rr, up, dn) : 0);
        if (D) { const d0 = P[i]!, nb = [l, rr, up, dn]; for (const j of nb) { const dj = P[j]!; nv += dark * (g[j]! * Math.max(0, d0 - dj) - vv * Math.max(0, dj - d0)); } }
        V2[h]![i] = Math.max(0, nv); }
    }
    U.set(U2); for (let h = 0; h < 3; h++) V[h]!.set(V2[h]!);

    if (t >= STEPS - 1000 && t % 50 === 0) {
      const lab = new Int32Array(N * N).fill(-1), hues: number[] = []; let nl = 0;
      for (let i = 0; i < N * N; i++) { const ti = V[0]![i]! + V[1]![i]! + V[2]![i]!; if (ti > 0.15 && lab[i] === -1) { const st = [i], acc = [0, 0, 0]; lab[i] = nl; while (st.length) { const c = st.pop()!, cx = c % N, cy = (c / N) | 0; for (let h = 0; h < 3; h++) acc[h]! += V[h]![c]!; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const j = idx(cx + dx, cy + dy); if (lab[j] === -1 && V[0]![j]! + V[1]![j]! + V[2]![j]! > 0.15) { lab[j] = nl; st.push(j); } } } hues.push(acc.indexOf(Math.max(...acc))); nl++; } }
      if (prevLab) { const ov = new Map<string, number>(); for (let i = 0; i < N * N; i++) if (lab[i]! >= 0 && prevLab[i]! >= 0) ov.set(`${prevLab[i]}:${lab[i]}`, (ov.get(`${prevLab[i]}:${lab[i]}`) ?? 0) + 1);
        const best = new Map<number, [number, number]>(); for (const [k, n] of ov) { const [pi, ci] = k.split(':').map(Number) as [number, number]; const b = best.get(ci); if (!b || n > b[1]) best.set(ci, [pi, n]); }
        const kids = new Map<number, number[]>(); for (const [ci, [pi]] of best) { (kids.get(pi) ?? kids.set(pi, []).get(pi)!).push(ci); }
        for (const [pi, cs] of kids) if (cs.length >= 2) { H.splits++; for (const ci of cs) if (hues[ci] === prevHue[pi]) H.same++; else H.diff++; } }
      prevLab = lab; prevHue = hues;
    }
    if (t % CHECK === 0) {
      const tot = new Float32Array(N * N), seen = new Uint8Array(N * N), hue = [0, 0, 0]; let area = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
      for (let i = 0; i < N * N; i++) { tot[i] = V[0]![i]! + V[1]![i]! + V[2]![i]!; if (D) { const dd = D[i]!, tt = tot[i]!; sx += dd; sy += tt; sxx += dd * dd; syy += tt * tt; sxy += dd * tt; } if (tot[i]! > 0.15) { area++; let bh = 0; for (let h = 1; h < 3; h++) if (V[h]![i]! > V[bh]![i]!) bh = h; hue[bh]!++; } }
      let blobs = 0; for (let i = 0; i < N * N; i++) if (tot[i]! > 0.15 && !seen[i]) { blobs++; const st = [i]; seen[i] = 1; while (st.length) { const c = st.pop()!, cx = c % N, cy = (c / N) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const j = idx(cx + dx, cy + dy); if (!seen[j] && tot[j]! > 0.15) { seen[j] = 1; st.push(j); } } } }
      const n = N * N, cov = sxy / n - (sx / n) * (sy / n), vx = sxx / n - (sx / n) ** 2, vy = syy / n - (sy / n) ** 2;
      hist.push({ blobs, area, hues: hue, halo: D && vx > 0 && vy > 1e-9 ? +(cov / Math.sqrt(vx * vy)).toFixed(2) : 0 });
    }
  }
  return { hist, pav, H };
}
for (let s = first; s < first + count; s++) {
  const o = run(s), h = o.hist, last = h[h.length - 1]!, early = h[1]!, a0 = N * N;
  const verdict = last.area < 20 ? 'died' : last.area > 0.8 * a0 ? 'fills' : last.blobs >= 12 && last.area < 0.5 * a0 ? (last.blobs > early.blobs * 1.5 ? 'replicating' : 'many') : last.blobs >= 3 ? 'few' : 'one';
  console.log(JSON.stringify({ seed: s, mode: MODE, verdict, blobs: last.blobs, area: last.area, hues: last.hues.filter(x => x > 10).length, halo: last.halo, e: o.pav.energyFlux, m: o.pav.fluidMedium, r: o.pav.mineralPrecipitation, d: o.pav.fluidDensity, i: o.pav.inheritanceChannel, x: o.pav.dissipationRate, splits: o.H.splits, same: o.H.same, diff: o.H.diff }));
}
