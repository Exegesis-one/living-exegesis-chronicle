// How many different chemistries do the plants of a world make? bun scripts/audit-chem.ts <firstSeed> <count>  (RICH=1, CEILING=n)
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { phenotypeOf, CHEMISTRY } from '../src/lib/organism-phenotype';
import { RADIATE } from '../src/lib/trophic-fork';
if (process.env.CEILING) RADIATE.ceiling = +process.env.CEILING;
if (process.env.RICH) { RADIATE.rich = true; RADIATE.RETURN = 1; RADIATE.SETTLE = 60; }
if (process.env.SHARP) CHEMISTRY.SHARP = +process.env.SHARP;
const [a, b] = process.argv.slice(2), first = +(a ?? 1), n = +(b ?? 4);
for (let s = first; s < first + n; s++) {
  const w = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: s }, true), alive = w.radiation.nodes.filter(x => x.population > 0 && x.extinctAt === undefined && x.niche === 'harvester');
  const ch = alive.map(x => phenotypeOf({ descent: w }, x.id)?.chem).filter((c): c is NonNullable<typeof c> => !!c);
  const sig = new Set(ch.map(c => c.made.join(''))), per = new Float64Array(24); for (const c of ch) c.made.forEach((m, i) => per[i]! += m);
  const sd = (xs: number[]) => { const m = xs.reduce((p, q) => p + q, 0) / xs.length; return +Math.sqrt(xs.reduce((p, q) => p + (q - m) ** 2, 0) / xs.length).toFixed(2); };
  const genes = alive.map(x => (x as any).genome?.length ?? 0);
  console.log(JSON.stringify({ seed: s, makers: ch.length, distinctSets: sig.size, meanCompounds: +(ch.reduce((p, c) => p + c.compounds, 0) / Math.max(1, ch.length)).toFixed(1), compoundsEverMade: [...per].filter(x => x > 0).length, compoundsInAll: [...per].filter(x => x === ch.length).length, sd: { sweet: sd(ch.map(c => c.sweet)), chain: sd(ch.map(c => c.chain)), toxic: sd(ch.map(c => c.toxic)) }, meanGenes: +(genes.reduce((p, q) => p + q, 0) / Math.max(1, genes.length)).toFixed(1) }));
}
