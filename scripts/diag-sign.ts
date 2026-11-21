// bun scripts/diag-sign.ts <trace-off.json> <trace-on.json>
// Does reading sign pay? Compares hunts with sign off and on: success, how common the chosen kind was (rel), and whether better sensers do better.
import { readFileSync } from 'fs';
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const corr = (a: number[], b: number[]) => { const ma = mean(a), mb = mean(b); const c = mean(a.map((x, i) => (x - ma) * (b[i]! - mb))); return c / (Math.sqrt(mean(a.map(x => (x - ma) ** 2)) * mean(b.map(x => (x - mb) ** 2))) || 1); };
for (const f of process.argv.slice(2)) {
  const rows: any[] = JSON.parse(readFileSync(f, 'utf8')), ok = rows.map(r => +r.ok);
  const third = (lo: number, hi: number) => { const s = rows.map(r => r.sens).sort((a, b) => a - b), a = s[Math.floor(lo * s.length)]!, b = s[Math.min(s.length - 1, Math.floor(hi * s.length))]!; const xs = rows.filter(r => r.sens >= a && r.sens <= b); return mean(xs.map(r => +r.ok)); };
  console.log(`${f.split('/').pop()}: ${rows.length} hunts; success ${(100 * mean(ok)).toFixed(1)}%; mean rel of the kind chosen ${mean(rows.map(r => r.rel)).toFixed(2)}; mean sign share of the kind chosen ${mean(rows.map(r => r.sg)).toFixed(2)}`);
  const adv = rows.map(r => r.pHit - r.pAvg), sens = rows.map(r => r.sens), cut = [...sens].sort((a, b) => a - b), lo = adv.filter((_, i) => sens[i]! <= cut[Math.floor(0.33 * cut.length)]!), hi = adv.filter((_, i) => sens[i]! >= cut[Math.floor(0.67 * cut.length)]!);
  console.log(`   advantage of the kind chosen over the average kind there (hit chance): all ${(100 * mean(adv)).toFixed(1)} pts; low-sensing third ${(100 * mean(lo)).toFixed(1)}; top third ${(100 * mean(hi)).toFixed(1)}`);
  console.log(`   success by sensing, low third ${(100 * third(0, 0.33)).toFixed(1)}% / top third ${(100 * third(0.67, 1)).toFixed(1)}%; corr(sensing, rel chosen) ${corr(rows.map(r => r.sens), rows.map(r => r.rel)).toFixed(3)}; corr(sign share, success) ${corr(rows.map(r => r.sg), ok).toFixed(3)}`);
}
