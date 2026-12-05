// Is the web learnable, and does depth pay? Predict next year's food and hazard from N years of history with models of rising depth.
//   bun scripts/web-learn.ts [worlds=40] [P-overrides as k=v ...]
import { buildWeb, runWeb, observe, outcome, WEB, type WebParams } from '../src/lib/native-web';
const a = process.argv.slice(2), worlds = +(a[0] ?? 40); const P: WebParams = { ...WEB.P }; for (const kv of a.slice(1)) { const [k, v] = kv.split('='); (P as unknown as Record<string, number>)[k!] = +v!; }
// least squares on a handful of features, small ridge
function fit(X: number[][], y: number[]) { const m = X[0]!.length, A = Array.from({ length: m }, () => new Array(m).fill(0)), b = new Array(m).fill(0); for (let i = 0; i < X.length; i++) for (let p = 0; p < m; p++) { b[p] += X[i]![p]! * y[i]!; for (let q = 0; q < m; q++) A[p]![q] += X[i]![p]! * X[i]![q]!; } for (let p = 0; p < m; p++) A[p]![p] += 0.5;
  for (let c = 0; c < m; c++) { let piv = c; for (let r = c + 1; r < m; r++) if (Math.abs(A[r]![c]!) > Math.abs(A[piv]![c]!)) piv = r; [A[c], A[piv]] = [A[piv]!, A[c]!]; [b[c], b[piv]] = [b[piv], b[c]]; for (let r = c + 1; r < m; r++) { const f = A[r]![c]! / A[c]![c]!; for (let q = c; q < m; q++) A[r]![q] -= f * A[c]![q]!; b[r] -= f * b[c]; } }
  const w = new Array(m).fill(0); for (let r = m - 1; r >= 0; r--) { let s = b[r]; for (let q = r + 1; q < m; q++) s -= A[r]![q]! * w[q]; w[r] = s / A[r]![r]!; } return w; }
const pred = (w: number[], x: number[]) => w.reduce((s, v, i) => s + v * x[i]!, 0);
const r2 = (y: number[], p: number[]) => { const m = y.reduce((s, v) => s + v, 0) / y.length; const sst = y.reduce((s, v) => s + (v - m) ** 2, 0), sse = y.reduce((s, v, i) => s + (v - p[i]!) ** 2, 0); return 1 - sse / sst; };
const HIST = [8, 16, 32, 64];
const out: Record<string, Record<string, number[]>> = {};
for (let s = 1; s <= worlds; s++) {
  const web = buildWeb(s * 7919, P), x = runWeb(s * 7919, web, 200 + 80, P), obs = x.map((_, t) => observe(s * 7919, x, t, P));
  const tgt = (t: number) => outcome(web, x[t + 1]!);
  // features by depth: 0 = only last year's outcome-ish (the base weather node); 1 = every species' last reading; 2 = readings of the last 3 years; 3 = depth-2 plus pairwise products (gates)
  const feat = (t: number, d: number) => { const f: number[] = [1, obs[t]![0]!]; if (d >= 1) for (let i = 1; i < web.n; i++) f.push(obs[t]![i]!); if (d >= 2) for (const l of [1, 2]) if (t - l >= 0) for (let i = 0; i < web.n; i++) f.push(obs[t - l]![i]!); if (d >= 3) for (let i = 1; i < web.n; i++) for (let j = i + 1; j < web.n; j++) f.push(obs[t]![i]! * obs[t]![j]!); return f; };
  for (const H of HIST) for (const d of [0, 1, 2, 3]) {
    const tr = Array.from({ length: H }, (_, k) => 3 + k), te = Array.from({ length: 60 }, (_, k) => 3 + H + k);
    for (const key of ['food', 'hazard'] as const) {
      const w = fit(tr.map(t => feat(t, d)), tr.map(t => tgt(t)[key])); const sc = r2(te.map(t => tgt(t)[key]), te.map(t => pred(w, feat(t, d))));
      ((out[`${key} H=${H}`] ??= {})[`depth${d}`] ??= []).push(sc);
    }
  }
}
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(14), Object.entries(v).map(([d, a]) => `${d} ${(a.reduce((s, x) => s + Math.max(-1, x), 0) / a.length).toFixed(2)}`).join('  '));
