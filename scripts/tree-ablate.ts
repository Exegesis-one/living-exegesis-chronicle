// What does complexity depend on? Take validated candidates, remove one thing at a time, compare to the intact world on the same seeds.
//   bun scripts/tree-ablate.ts <candidates.json> <out.json> [reps=6] [which=2]
import { readFileSync, writeFileSync } from 'node:fs';
import { runTree, type TolEnv } from '../src/lib/tree-of-life';
const [inp, out, reps = '6', which = '2'] = process.argv.slice(2);
const cands = (JSON.parse(readFileSync(inp!, 'utf8')).candidates as { env: TolEnv }[]).slice(0, +which);
const seeds = Array.from({ length: +reps }, (_, i) => 70000 + i * 17);
const arms: [string, (e: TolEnv) => TolEnv][] = [
  ['intact', e => e], ['no oxygen', e => ({ ...e, kill: 'oxy' })], ['no predation', e => ({ ...e, kill: 'pred' })], ['no parasitism', e => ({ ...e, kill: 'par' })],
  ['no endosymbiosis', e => ({ ...e, esym: 0 })], ['no gene transfer', e => ({ ...e, hgt: 0 })], ['no seasons', e => ({ ...e, seasonAmp: 0 })], ['no disturbance', e => ({ ...e, disturb: 0 })],
  ['uniform space', e => ({ ...e, patch: 0 })], ['half light', e => ({ ...e, light: e.light / 2 })], ['half vents', e => ({ ...e, vent: e.vent / 2 })], ['no dispersal', e => ({ ...e, disperse: 0.005 })],
];
const rows: Record<string, unknown>[] = [];
for (const [name, f] of arms) {
  const rs = cands.flatMap(c => seeds.map(s => runTree(f(c.env), s, 2400, false)));
  const mean = (g: (r: typeof rs[0]) => number) => rs.reduce((a, r) => a + g(r), 0) / rs.length;
  const row = { arm: name, score: +mean(r => r.score).toFixed(3), maxC: +mean(r => r.parts.maxC).toFixed(2), euk: +mean(r => r.parts.euk).toFixed(1), multi: +mean(r => r.parts.multi).toFixed(1), rich: +mean(r => r.parts.rich).toFixed(1), depth: +mean(r => r.parts.depth).toFixed(2), persist: +mean(r => r.parts.persist).toFixed(2), n: rs.length };
  console.log(JSON.stringify(row)); rows.push(row);
}
writeFileSync(out!, JSON.stringify(rows));
