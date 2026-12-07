// Fibre qualities of plants and how they spread; does a small change grade a fibre? bun scripts/audit-fibre.ts <first> <count> RICH=1
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { phenotypeOf, FIBRE } from '../src/lib/organism-phenotype';
import { affordancesOf, USES } from '../src/lib/native-uses';
import { RADIATE } from '../src/lib/trophic-fork';
FIBRE.on = true; USES.THREAD = true;
if (process.env.RICH) { RADIATE.rich = true; RADIATE.RETURN = 1; RADIATE.SETTLE = 60; }
const [a, b] = process.argv.slice(2), first = +(a ?? 1), n = +(b ?? 3);
const sd = (xs: number[]) => { const m = xs.reduce((p, q) => p + q, 0) / (xs.length || 1); return +Math.sqrt(xs.reduce((p, q) => p + (q - m) ** 2, 0) / (xs.length || 1)).toFixed(2); };
for (let s = first; s < first + n; s++) {
  const w = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: s }, true), nodes = w.radiation.nodes.filter(x => x.niche === 'harvester');
  const alive = nodes.filter(x => x.population > 0 && x.extinctAt === undefined), ph = alive.map(x => phenotypeOf({ descent: w }, x.id)!).filter(Boolean);
  const th = ph.map(p => affordancesOf(p).find(x => x.use === 'thread')?.s ?? 0), has = th.filter(x => x > 0);
  // parent-child step in fibre
  const steps: number[] = []; for (const x of alive.slice(0, 80)) { const par = x.parents?.[0] ? phenotypeOf({ descent: w }, x.parents[0]) : undefined, me = phenotypeOf({ descent: w }, x.id); if (par?.fibre && me?.fibre) steps.push(Math.abs(me.fibre.length - par.fibre.length)); }
  console.log(JSON.stringify({ seed: s, makers: ph.length, fibreSd: { length: sd(ph.map(p => p.fibre!.length)), strength: sd(ph.map(p => p.fibre!.strength)), soft: sd(ph.map(p => p.fibre!.soft)) }, withThread: has.length, threadQuality: has.length ? { min: +Math.min(...has).toFixed(2), max: +Math.max(...has).toFixed(2) } : null, stepMedian: +steps.sort((p, q) => p - q)[Math.floor(steps.length / 2)]!.toFixed(3), stepP10: +steps[Math.floor(steps.length * 0.1)]!.toFixed(3), n: steps.length }));
}
