// Cheap pre-screen: bun scripts/screen-seeds.ts from to  -> prints seeds whose descent reaches a sapient lineage
// and founds people and sites (the preconditions for stories). Writes public/worlds/screened.json; bake only "viable".
import { writeFileSync, mkdirSync } from 'fs';
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { foundNativeCivilization } from '../src/lib/native-civilization';
import { enableSystems } from '../src/lib/native-systems';
import { substrateOf, pickSet, type Substrate } from '../src/lib/substrate';
import { RADIATE } from '../src/lib/trophic-fork';
// RICH=1 screens under the rich radiation (habitat, no sapience telos, land people).
if (process.env.RICH) RADIATE.rich = true;
const [from, to] = process.argv.slice(2).map(Number) as [number, number];
enableSystems(); // the substrate is read under the systems the worlds are baked with
const PICK = Number(process.env.PICK ?? 0), subs: { seed: number; s: Substrate }[] = [];
const viable: number[] = [], rejected: { seed: number; why: string }[] = [];
for (let seed = from; seed <= to; seed++) {
  try {
    const w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true));
    const why = w.descent.faults[0] ?? (!w.people.length ? 'no founders' : !w.sites.length ? 'no inhabited sites' : !w.descent.body?.settled ? 'no settled body' : '');
    if (why) rejected.push({ seed, why }); else { viable.push(seed); const sb = substrateOf(w); if (sb) subs.push({ seed, s: sb }); }
    console.log(`seed ${seed}: ${why || 'viable'}`);
  } catch (e) { rejected.push({ seed, why: String(e).slice(0, 80) }); console.log(`seed ${seed}: error`); }
}
mkdirSync('public/worlds', { recursive: true });
writeFileSync(process.env.RICH ? 'public/worlds/screened-rich.json' : 'public/worlds/screened.json', JSON.stringify({ from, to, viable, rejected, substrate: Object.fromEntries(subs.map(x => [x.seed, x.s])) }, null, 1));
console.log(`viable ${viable.length}/${to - from + 1}: ${viable.join(' ')}`);
if (PICK) { const set = pickSet(subs, PICK); console.log(`\nbest ${PICK} by substrate (score, spread):`); for (const x of set) console.log(`  seed ${x.seed}: ${x.s.score.toFixed(2)} | ${x.s.fingers}f×${x.s.arms}arms, ${x.s.channels.join('+')}, ${x.s.syllables} syl, media ${x.s.mediaKinds.join('/') || 'none'} (${x.s.lasts}g, ${x.s.regime}), ${x.s.founders} founders, ${x.s.sites} sites`); console.log(`BAKE: ${set.map(x => x.seed).join(' ')}`); }
