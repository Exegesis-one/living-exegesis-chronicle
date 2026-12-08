// Does the IAS (six enums) change the outcome? Per-world outcome by enum value. bun scripts/audit-ias.ts <first> <count> RICH=1
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { phenotypeOf } from '../src/lib/organism-phenotype';
import { RADIATE } from '../src/lib/trophic-fork';
if (process.env.RICH) { RADIATE.rich = true; RADIATE.RETURN = 1; RADIATE.SETTLE = 60; }
const [a, b] = process.argv.slice(2), first = +(a ?? 1), n = +(b ?? 30);
const sd = (xs: number[]) => { const m = xs.reduce((p, q) => p + q, 0) / (xs.length || 1); return Math.sqrt(xs.reduce((p, q) => p + (q - m) ** 2, 0) / (xs.length || 1)); };
const rows: any[] = [];
for (let s = first; s < first + n; s++) {
  const w = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: s }, true), alive = w.radiation.nodes.filter(x => x.population > 0 && x.extinctAt === undefined), mk = alive.filter(x => x.niche === 'harvester'), ea = alive.filter(x => x.niche === 'ingestor');
  const ph = mk.map(x => phenotypeOf({ descent: w }, x.id)).filter(Boolean) as NonNullable<ReturnType<typeof phenotypeOf>>[];
  const forms = new Set(ph.map(p => ['form', 'support', 'organ', 'fruit', 'surface'].map(k => p.s[k as never]).join('|')));
  const sapient = ea.some(x => x.traits.memory > 0.5 && x.traits.manipulation > 0.5);
  rows.push({ seed: s, ...w.pav, makers: mk.length, eaters: ea.length, recyclers: alive.filter(x => x.niche === 'recycler').length, forms: forms.size, chainSd: +sd(ph.map(p => p.chem?.chain ?? 0)).toFixed(3), toxicSd: +sd(ph.map(p => p.chem?.toxic ?? 0)).toFixed(3), gens: (w as any).generations ?? 0, sapient });
}
console.log(JSON.stringify(rows));
