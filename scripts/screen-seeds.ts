// Cheap pre-screen: bun scripts/screen-seeds.ts from to  -> prints seeds whose descent reaches a sapient lineage
// and founds people and sites (the preconditions for stories). Writes public/worlds/screened.json; bake only "viable".
import { writeFileSync, mkdirSync } from 'fs';
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { foundNativeCivilization } from '../src/lib/native-civilization';
import { RADIATE } from '../src/lib/trophic-fork';
// RICH=1 screens under the rich radiation (habitat, no sapience telos, land people).
if (process.env.RICH) RADIATE.rich = true;
const [from, to] = process.argv.slice(2).map(Number) as [number, number];
const viable: number[] = [], rejected: { seed: number; why: string }[] = [];
for (let seed = from; seed <= to; seed++) {
  try {
    const w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true));
    const why = w.descent.faults[0] ?? (!w.people.length ? 'no founders' : !w.sites.length ? 'no inhabited sites' : !w.descent.body?.settled ? 'no settled body' : '');
    if (why) rejected.push({ seed, why }); else viable.push(seed);
    console.log(`seed ${seed}: ${why || 'viable'}`);
  } catch (e) { rejected.push({ seed, why: String(e).slice(0, 80) }); console.log(`seed ${seed}: error`); }
}
mkdirSync('public/worlds', { recursive: true });
writeFileSync(process.env.RICH ? 'public/worlds/screened-rich.json' : 'public/worlds/screened.json', JSON.stringify({ from, to, viable, rejected }, null, 1));
console.log(`viable ${viable.length}/${to - from + 1}: ${viable.join(' ')}`);
