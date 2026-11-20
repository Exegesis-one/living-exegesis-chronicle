// bun scripts/diag-patch.ts <seed...>   PATCH=1 turns patchy persistent food on. Compares the traits of the eaters that stand at the end of the descent.
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { RADIATE } from '../src/lib/trophic-fork'; import { PATCH } from '../src/lib/trophic-fork';
RADIATE.rich = true; RADIATE.RETURN = 1; RADIATE.SETTLE = 60; PATCH.on = !!process.env.PATCH; if (process.env.RHO) PATCH.RHO = +process.env.RHO; if (process.env.RAD) Object.assign(RADIATE, JSON.parse(process.env.RAD)); if (process.env.PATCHCFG) Object.assign(PATCH, JSON.parse(process.env.PATCHCFG));
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
for (const seed of process.argv.slice(2)) {
  const d: any = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: +seed } as any, true), nodes = (d.descent ?? d).radiation.nodes as any[];
  const live = nodes.filter(n => n.extinctAt === undefined && n.niche === 'ingestor'), hv = nodes.filter(n => n.extinctAt === undefined && n.niche === 'harvester');
  const f = (k: string) => { const a = live.map(n => n.traits[k] as number), m = mean(a); return `${m.toFixed(2)}±${Math.sqrt(mean(a.map(x => (x - m) ** 2))).toFixed(2)}`; };
  console.log(`seed ${seed} patch=${PATCH.on}: ${nodes.length} nodes, ${live.length} eaters, ${hv.length} makers | sensing ${f('sensing')} memory ${f('memory')} mobility ${f('mobility')} manip ${f('manipulation')} size ${f('size')} | gens ${Math.max(...nodes.map(n => n.generation))}`);
}
