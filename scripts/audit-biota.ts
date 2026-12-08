// Audit of the living kinds each world's descent leaves: how many, of what niche, how far they differ in body traits and chemistry.
// bun scripts/audit-biota.ts <firstSeed> <count>
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { phenotypeOf } from '../src/lib/organism-phenotype';
import { RADIATE } from '../src/lib/trophic-fork';
import { CLOUD, cloudWorldOf } from '../src/lib/cloud-field';
if (process.env.CLOUD) CLOUD.on = true;
if (process.env.CEILING) RADIATE.ceiling = +process.env.CEILING;
if (process.env.RICH) { RADIATE.rich = true; RADIATE.RETURN = 1; RADIATE.SETTLE = 60; }
const [a, b] = process.argv.slice(2), first = +(a ?? 1), n = +(b ?? 20);
const sd = (xs: number[]) => { if (xs.length < 2) return 0; const m = xs.reduce((p, q) => p + q, 0) / xs.length; return Math.sqrt(xs.reduce((p, q) => p + (q - m) ** 2, 0) / xs.length); };
const r2 = (x: number) => Math.round(100 * x) / 100;
for (let s = first; s < first + n; s++) {
  const w = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: s }, true), nodes = w.radiation.nodes, alive = nodes.filter(x => x.population > 0 && x.extinctAt === undefined);
  const by = (k: string) => alive.filter(x => x.niche === k);
  const maker = by('harvester'), eater = by('ingestor');
  const chem = (xs: typeof alive, f: 'sweet' | 'chain' | 'toxic' | 'bitter') => xs.map(x => phenotypeOf({ descent: w }, x.id)?.chem?.[f]).filter((v): v is number => v !== undefined);
  const traitsSd = (xs: typeof alive) => r2(sd(xs.map(x => Object.values(x.traits).reduce((p, q) => p + q, 0))));
  console.log(JSON.stringify({ founders: CLOUD.on ? cloudWorldOf(w.seed, w.pav).founders.length : 0, formsMaker: new Set(maker.map(x => ['form', 'support', 'organ', 'fruit', 'surface'].map(k => phenotypeOf({ descent: w }, x.id)?.s[k as never]).join('|'))).size, seed: s, total: nodes.length, alive: alive.length, extinct: nodes.length - alive.length, maker: maker.length, eater: eater.length, recycler: by('recycler').length, microbe: by('microbe').length, gens: Math.max(0, ...nodes.map(x => x.generation)), traitSdMaker: traitsSd(maker), traitSdEater: traitsSd(eater), chemSdMaker: { sweet: r2(sd(chem(maker, 'sweet'))), chain: r2(sd(chem(maker, 'chain'))), toxic: r2(sd(chem(maker, 'toxic'))) }, chemSdEater: { sweet: r2(sd(chem(eater, 'sweet'))), toxic: r2(sd(chem(eater, 'toxic'))) }, faults: w.faults.length }));
}
