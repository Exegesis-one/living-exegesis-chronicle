// End-to-end check of the multicellular rung: full natural runs (nothing injected), counting multicellular lineages alive at the end.
//   bun scripts/tree-ladder.ts <candidates.json> [reps=6] [which=2]
import { readFileSync } from 'node:fs';
import { runTree, TUNE, type TolEnv } from '../src/lib/tree-of-life';
const [inp, reps = '6', which = '2'] = process.argv.slice(2); const cands = (JSON.parse(readFileSync(inp!, 'utf8')).candidates as { env: TolEnv }[]).slice(0, +which);
const arms = [{ name: 'gape 0.9 + fac 0.01 + limit (best, 12 seeds)', dl: 0.05, from: 1.5, big: 1, ss: 0, fac: 0.01, gp: 0.9, bs: 0.6 }, { name: 'gape 0.97 + fac 0.01 + limit', dl: 0.05, from: 1.5, big: 1, ss: 0, fac: 0.01, gp: 0.97, bs: 0.6 }, { name: 'gape 0.9 + fac 0.01 + limit + pool supply 1.0', dl: 0.05, from: 1.5, big: 1, ss: 0, fac: 0.01, gp: 0.9, bs: 1.0 }];
for (const a of arms) { TUNE.diffLimit = a.dl; TUNE.diffFrom = a.from; TUNE.bigNiche = a.big; TUNE.sizeSelect = a.ss; TUNE.facultative = a.fac; TUNE.gape = a.gp; TUNE.bigSupply = a.bs; const mc: number[] = [], mx: number[] = [], sc: number[] = [], eu: number[] = [];
  for (const c of cands) for (let i = 0; i < +reps; i++) { const r = runTree(c.env, 50000 + 19 * i, 2400, true); mc.push(r.roster.filter(q => Number(q['mc']) > 0.4 && Number(q['cmp']) > 0.4).length); mx.push(Math.max(...r.roster.map(q => Number(q['mc'])))); sc.push(r.score); eu.push(r.roster.filter(q => Number(q['cmp']) > 0.5).length); }
  const m = (v: number[]) => +(v.reduce((x, y) => x + y, 0) / v.length).toFixed(2);
  console.log(JSON.stringify({ arm: a.name, runsWithMulticellular: mc.filter(x => x > 0).length, runs: mc.length, meanAlive: m(mc), maxMc: m(mx), eukaryotes: m(eu), score: m(sc) })); }
