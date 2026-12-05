// Invasion test for a trait step: at epoch T one mutant of the commonest eukaryote with multicellularity `mc` is founded; how does its lineage fare by the end?
//   bun scripts/tree-invade.ts <candidates.json> <out.json> [reps=4] [which=1] [T=1500]
import { writeFileSync, readFileSync } from 'node:fs';
import { runTree, TUNE, type TolEnv } from '../src/lib/tree-of-life';
const [inp, out, reps = '4', which = '1', T = '1500'] = process.argv.slice(2); const cands = (JSON.parse(readFileSync(inp!, 'utf8')).candidates as { env: TolEnv }[]).slice(0, +which);
// mc -1 is a pure clone of the resident (the control: should hold near 1)
const arms = [{ name: 'as is', up: 0, cost: 1 }, { name: 'uptake +1.0, cost x0.25', up: 1.0, cost: 0.25 }, { name: 'uptake +2.0, cost x0', up: 2.0, cost: 0 }];
const rows: { arm: string; mc: number; meanGrowth: number; rel?: number }[] = []; const ctl: Record<string, number> = {};
for (const a of arms) for (const mc of [-1, 0.2, 0.4, 0.6, 0.9]) { TUNE.mcUptake = a.up; TUNE.mcCost = a.cost; const ratio: number[] = []; let none = 0;
  for (const c of cands) for (let i = 0; i < +reps; i++) { const r = runTree(c.env, 70000 + 17 * i, 2400, false, { t: +T, mc }); if (!r.injected) { none++; continue; } ratio.push(r.injected.totEnd / r.injected.tot0); }
  const m = ratio.length ? +(ratio.reduce((x, y) => x + y, 0) / ratio.length).toFixed(2) : 0; const med = ratio.sort((x, y) => x - y)[ratio.length >> 1] ?? 0;
  if (mc < 0) ctl[a.name] = m; const row = { arm: a.name, mc, meanGrowth: m, rel: ctl[a.name] ? +(m / ctl[a.name]!).toFixed(2) : undefined, medianGrowth: +med.toFixed(2), runs: ratio.length, noHost: none }; rows.push(row); console.log(JSON.stringify(row)); }
writeFileSync(out!, JSON.stringify(rows));
