// Counterfactual probe for a stalled rung (multicellularity): which small change to costs or opportunities lets it persist?
//   bun scripts/tree-midpoint.ts <candidates.json> <out.json> [reps=3] [which=2]
import { writeFileSync, readFileSync } from 'node:fs';
import { runTree, TUNE, type TolEnv } from '../src/lib/tree-of-life';
const [inp, out, reps = '3', which = '2'] = process.argv.slice(2); const cands = (JSON.parse(readFileSync(inp!, 'utf8')).candidates as { env: TolEnv }[]).slice(0, +which);
const arms: { name: string; up: number; cost: number; kill?: 'pred' }[] = [
  { name: 'as is', up: 0, cost: 1 }, { name: 'cost x0.5', up: 0, cost: 0.5 }, { name: 'cost x0.25', up: 0, cost: 0.25 },
  { name: 'uptake +0.2', up: 0.2, cost: 1 }, { name: 'uptake +0.5', up: 0.5, cost: 1 }, { name: 'uptake +1.0', up: 1.0, cost: 1 },
  { name: 'uptake +0.5, cost x0.5', up: 0.5, cost: 0.5 }, { name: 'no predation', up: 0, cost: 1, kill: 'pred' }, { name: 'no predation, uptake +0.5', up: 0.5, cost: 1, kill: 'pred' }];
const rows: unknown[] = [];
for (const a of arms) { TUNE.mcUptake = a.up; TUNE.mcCost = a.cost; const mc: number[] = [], mx: number[] = [], sc: number[] = [], ev: number[] = [];
  for (const c of cands) for (let i = 0; i < +reps; i++) { const env = { ...c.env, ...(a.kill ? { kill: a.kill } : {}) }; const r = runTree(env, 70000 + 17 * i, 2400, true); mc.push(r.roster.filter(q => Number(q['mc']) > 0.4 && Number(q['cmp']) > 0.4).length); mx.push(Math.max(...r.roster.map(q => Number(q['mc'])))); sc.push(r.score); ev.push(r.events.filter(e => e.what === 'multicellular').length); }
  const m = (v: number[]) => +(v.reduce((x, y) => x + y, 0) / v.length).toFixed(2); const row = { arm: a.name, multicellular_alive: m(mc), max_mc: m(mx), events: m(ev), score: m(sc), n: mc.length }; rows.push(row); console.log(JSON.stringify(row)); }
writeFileSync(out!, JSON.stringify(rows));
