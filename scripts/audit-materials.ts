// What non-living kinds do worlds have? bun scripts/audit-materials.ts <first> <count>  (no people needed)
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { materialsOf } from '../src/lib/native-materials';
const [a, b] = process.argv.slice(2), first = +(a ?? 1), n = +(b ?? 20);
let withPair = 0, tot = 0;
for (let s = first; s < first + n; s++) {
  const d = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: s }, true), ms = materialsOf({ descent: d } as never), fuel = ms.filter(x => x.latent.burns > 0.4).length, edge = ms.filter(x => x.latent.edge > 0.6).length, poles = ms.filter(x => x.latent.pole).length, pull = ms.filter(x => x.latent.pullable).length;
  tot++; if (poles && pull) withPair++;
  console.log(JSON.stringify({ seed: s, mineral: d.pav.mineralPrecipitation, fuel, edge, poles, pullable: pull }));
}
console.log(JSON.stringify({ worlds: tot, withPolePullablePair: withPair }));
