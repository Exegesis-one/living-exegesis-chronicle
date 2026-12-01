// Instrumentation only: grow seed N to T ticks twice (random splitting vs splitting grounded in trouble) and compare the 'a word divided' records. bun scripts/audit-splits.ts [seed] [ticks]
import { EXTEND } from '../src/lib/native-naming';
import { RADIATE } from '../src/lib/trophic-fork';
import { ARTIC, GRIP } from '../src/lib/signal-channels';
import { IMPORT } from '../src/lib/native-importance';
import { FORAGE } from '../src/lib/native-foraging';
import { FIRE } from '../src/lib/native-ecology';
import { PREP } from '../src/lib/native-preparation';
import { INTOX } from '../src/lib/native-intoxicant';
import { FLORA } from '../src/lib/native-flora';
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { foundNativeCivilization, growNativeCivilization } from '../src/lib/native-civilization';
const seed = Number(process.argv[2] ?? 34), T = Number(process.argv[3] ?? 6000);
RADIATE.rich = true; RADIATE.RETURN = 1; RADIATE.SETTLE = 60; FORAGE.real = true; FIRE.on = true; PREP.on = true; INTOX.on = true; FLORA.on = true; GRIP.on = true; ARTIC.on = true; IMPORT.on = true; EXTEND.on = true;
for (const grounded of [false, true]) {
  EXTEND.grounded = grounded; let w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true)); const t0 = Date.now();
  while (w.ticks < T) { const n = growNativeCivilization(w, 512, false); if (n === w) break; w = n; }
  const sp = w.records.filter(r => r.process === 'a word divided'), ext = w.descent.lexicon.filter(l => l.how === 'extension').length, ev = sp.filter(r => ((r as { evidence?: string[] }).evidence ?? []).length).length;
  console.log(`${grounded ? 'GROUNDED' : 'random  '} ticks ${w.ticks} people ${w.people.length} lexicon ${w.descent.lexicon.length} still-extended ${ext} splits ${sp.length} with-evidence ${ev} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  for (const r of sp.slice(0, 3)) console.log('   ', r.reason.slice(0, 230));
}
