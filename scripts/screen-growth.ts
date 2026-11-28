// bun scripts/screen-growth.ts <out.jsonl> <ticks> <seed> [seed ...] -- grow each seed with the living systems, SURPLUS and TIERS on, and append one JSON line per seed: how far its people got (native-complexity.ts). Worlds that develop into towns are the viable ones to bake.
import { appendFileSync } from 'fs';
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { foundNativeCivilization, growNativeCivilization } from '../src/lib/native-civilization';
import { enableLiving } from '../src/lib/native-systems';
import { SURPLUS } from '../src/lib/native-kinship';
import { POLITY } from '../src/lib/native-polity';
import { complexityOf } from '../src/lib/native-complexity';
const [out, ticks, ...seeds] = process.argv.slice(2); enableLiving(); SURPLUS.on = true; POLITY.TIERS = true;
for (const s of seeds.map(Number)) {
  const t0 = Date.now();
  try {
    let w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: s } as any, true)); if (!w.sites.length) { appendFileSync(out!, JSON.stringify({ seed: s, failed: 'no sites' }) + '\n'); continue; }
    w = growNativeCivilization(w, Number(ticks), false); const d = Object.fromEntries(complexityOf(w).map(x => [x.id, x.value]));
    appendFileSync(out!, JSON.stringify({ seed: s, ticks: w.ticks, secs: Math.round((Date.now() - t0) / 1000), ...d }) + '\n');
  } catch (e) { appendFileSync(out!, JSON.stringify({ seed: s, failed: String(e).slice(0, 120) }) + '\n'); }
}
