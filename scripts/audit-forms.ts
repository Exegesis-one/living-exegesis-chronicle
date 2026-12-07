// Do mutations make new plant forms, and are any of them like cotton (a seed-hair that could be spun)? bun scripts/audit-forms.ts <first> <count>  RICH=1
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { phenotypeOf } from '../src/lib/organism-phenotype';
import { RADIATE } from '../src/lib/trophic-fork';
if (process.env.RICH) { RADIATE.rich = true; RADIATE.RETURN = 1; RADIATE.SETTLE = 60; }
const [a, b] = process.argv.slice(2), first = +(a ?? 1), n = +(b ?? 4);
for (let s = first; s < first + n; s++) {
  const w = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: s }, true), nodes = w.radiation.nodes, by = new Map(nodes.map(x => [x.id, x]));
  const alive = nodes.filter(x => x.population > 0 && x.extinctAt === undefined && x.niche === 'harvester');
  const fluff = (p: any) => (p.s.fruit === 'pod' || p.s.fruit === 'dry') && p.s.surface === 'furred';
  let cot = 0, fresh = 0, novelAny = 0, withParentNoFluff = 0, ever = 0;
  const forms = new Set<string>();
  for (const x of alive) { const p = phenotypeOf({ descent: w }, x.id); if (!p) continue; forms.add(['form', 'support', 'organ', 'fruit', 'surface', 'store'].map(k => p.s[k as never]).join('|')); if (p.novel.length) novelAny++; if (fluff(p)) { cot++; const par = x.parents?.[0] ? phenotypeOf({ descent: w }, x.parents[0]) : undefined; if (par && !fluff(par)) fresh++; } }
  for (const x of nodes.filter(x => x.niche === 'harvester')) { const p = phenotypeOf({ descent: w }, x.id); if (p && fluff(p)) ever++; }
  console.log(JSON.stringify({ seed: s, makers: alive.length, distinctForms: forms.size, withNovelChar: novelAny, fluffyPodNow: cot, arisenFromNonFluffyParent: fresh, fluffyEverBorn: ever, makersEverBorn: nodes.filter(x => x.niche === 'harvester').length }));
}
