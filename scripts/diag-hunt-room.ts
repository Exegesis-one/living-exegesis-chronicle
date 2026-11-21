// bun scripts/diag-hunt-room.ts <trace.json>
// How much of hunting success is something a person's own record of a kind cannot give her? Decomposes the odds of each hunt (logged) into parts she carries
// (her hand, the kind's mobility = catch) and parts that vary with the place and the moment (site herd level, depletion of the kind). Reports the share of
// variance in the odds each part holds, and how well a ledger-only guess (her running rate with the kind) predicts the actual outcome against a guess that also reads herd level and depletion.
import { readFileSync } from 'fs';
const rows: any[] = JSON.parse(readFileSync(process.argv[2]!, 'utf8')); const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const vari = (a: number[]) => { const m = mean(a); return mean(a.map(x => (x - m) ** 2)); };
const lg = (x: number) => Math.log(Math.max(1e-6, x));
// log odds = log(hand) + log(catch) + log(herb term) + log(1 - depl): variance shares by covariance
const parts = { hand: rows.map(r => lg(0.3 + 0.4 * r.man)), catch: rows.map(r => lg(r.catch)), herd: rows.map(r => lg(Math.min(1, 0.15 + 6 * r.herb))), kind: rows.map(r => lg(Math.min(1, 0.15 + 6 * r.herb * (r.rel ?? 1)) / Math.min(1, 0.15 + 6 * r.herb))), depl: rows.map(r => lg(1 - r.depl)) };
const tot = rows.map((_, i) => parts.hand[i]! + parts.catch[i]! + parts.herd[i]! + parts.kind[i]! + parts.depl[i]!), vt = vari(tot), cov = (a: number[]) => { const ma = mean(a), mt = mean(tot); return mean(a.map((x, i) => (x - ma) * (tot[i]! - mt))) / vt; };
console.log(`${rows.length} hunts, success ${(mean(rows.map(r => +r.ok)) * 100).toFixed(0)}%; share of variance in log odds:`);
for (const [k, a] of Object.entries(parts)) console.log(`  ${k.padEnd(6)} ${(cov(a) * 100).toFixed(0)}%`);
// predictive comparison, online: ledger-only vs ledger + herd + depletion (logistic via per-bin rates)
const hist = new Map<string, [number, number]>(); let b1 = 0, b2 = 0, n = 0;
const brier = (p: number, y: number) => (p - y) ** 2;
for (const r of rows) {
  const key = r.p + '|' + r.k, [ok, w] = hist.get(key) ?? [0, 0], led = (ok + 0.5) / (w + 1), y = +r.ok;
  const hz = Math.min(1, 0.15 + 6 * r.herb * (r.rel ?? 1)) * (1 - r.depl), withCue = Math.max(0.01, Math.min(0.99, led * 0.5 + 0.5 * (0.3 + 0.4 * r.man) * r.catch * hz));
  if (w >= 3) { b1 += brier(led, y); b2 += brier(withCue, y); n++; } hist.set(key, [ok + y, w + 1]);
}
console.log(`prediction error (Brier) on ${n} later hunts: ledger-only ${(b1 / n).toFixed(4)}, ledger+place cues ${(b2 / n).toFixed(4)}, gain ${(100 * (1 - b2 / b1)).toFixed(1)}%`);
