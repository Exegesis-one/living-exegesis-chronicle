// Offline baker: bun scripts/bake-worlds.ts [--ticks N] seed1 seed2 ...
// Grows each seed with the browser worker engine, then writes gzipped /public/worlds/seed-N.world and manifest.json.
// --ticks N keeps growing past readiness to N contacts (deeper generations). No pruning: every receipt stays citable.
import { gzipSync } from 'zlib';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'fs';
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { foundNativeCivilization, growNativeCivilization, nativeReadiness, nativeOntology } from '../src/lib/native-civilization';
import type { WorldManifest } from '../src/lib/static-worlds';

const args = process.argv.slice(2);
const ti = args.indexOf('--ticks'); const target = ti >= 0 ? Number(args.splice(ti, 2)[1]) : 0;
const seeds = args.map(Number).filter(n => Number.isInteger(n) && n >= 0);
const dir = 'public/worlds', mpath = `${dir}/manifest.json`;
mkdirSync(dir, { recursive: true });
const manifest: WorldManifest = existsSync(mpath) ? JSON.parse(readFileSync(mpath, 'utf8')) : { canonicalSeed: 23, seeds: [] };
for (const seed of seeds) {
  const t0 = Date.now();
  let w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true));
  if (w.descent.faults.length) { console.log(`seed ${seed}: faulted, skipped`); continue; }
  for (let done = 0; done < Math.max(24000, target); done += 512) {
    if (w.ticks >= Math.max(4000, target) && nativeReadiness(w, { quick: true }).ready) break;
    const next = growNativeCivilization(w, 512, false); if (next === w) break; w = next;
  }
  if (!nativeReadiness(w).ready) { console.log(`seed ${seed}: not ready at ${w.ticks}, skipped`); continue; }
  w.ontology = nativeOntology(w); w.replayComplete = true;
  const gz = gzipSync(Buffer.from(JSON.stringify(w))), file = `seed-${seed}.world`; // not .gz: hosts would add Content-Encoding and decode it twice
  writeFileSync(`${dir}/${file}`, gz);
  manifest.seeds = [...manifest.seeds.filter(s => s.seed !== seed), { seed, ticks: w.ticks, people: w.people.length, file, sizeBytes: gz.length }];
  writeFileSync(mpath, JSON.stringify(manifest, null, 1));
  console.log(`seed ${seed}: ${w.ticks} ticks, ${w.people.length} people, ${(gz.length / 1e6).toFixed(1)} MB, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
