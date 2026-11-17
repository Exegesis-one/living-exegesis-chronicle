// bun scripts/export-map.ts <seed> [out.json] -- the world's tile map as plain JSON for a viewer.
import { writeFileSync } from 'fs';
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { foundNativeCivilization } from '../src/lib/native-civilization';
import { mapSnapshot } from '../src/lib/native-map';
const seed = Number(process.argv[2] ?? 23), out = process.argv[3] ?? `map-${seed}.json`;
writeFileSync(out, JSON.stringify(mapSnapshot(foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true)))));
console.log('wrote', out);
