// Per-generation standing kinds by niche, with and without DETRITUS. bun scripts/audit-detritus.ts <seed>   env: DETRITUS CEILING SIGMA
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { CHEMISTRY } from '../src/lib/organism-phenotype';
import { RADIATE } from '../src/lib/trophic-fork';
import { CLOUD } from '../src/lib/cloud-field';
RADIATE.rich = true; RADIATE.RETURN = 1; RADIATE.SETTLE = 60; RADIATE.ceiling = +(process.env.CEILING ?? 400); CLOUD.on = true; CHEMISTRY.SHARP = 1;
RADIATE.DETRITUS = +(process.env.DETRITUS ?? 0); if (process.env.SIGMA) RADIATE.SIGMA = +process.env.SIGMA;
const s = +(process.argv[2] ?? 1), w = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: s }, true), ns = w.radiation.nodes;
const last = Math.max(...ns.map(n => n.generation)), rows: string[] = [];
for (let g = 0; g <= last; g += Math.max(1, Math.floor(last / 12))) {
  const at = ns.filter(n => n.generation <= g && (n.extinctAt === undefined || n.extinctAt > g)), c = (k: string) => at.filter(n => n.niche === k).length;
  rows.push(`gen ${g}: H ${c('harvester')} I ${c('ingestor')} R ${c('recycler')} M ${c('microbe')}`);
}
console.log(`seed ${s} DETRITUS ${RADIATE.DETRITUS} last gen ${last}\n` + rows.join('\n'));
