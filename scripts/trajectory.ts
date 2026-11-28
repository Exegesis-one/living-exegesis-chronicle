// bun scripts/trajectory.ts <seed> [--living] [--step 1024] [--to 8192] -- grow one world in steps and print its complexity profile (native-complexity.ts) at each, so early signs can be checked against what the world later became.
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { foundNativeCivilization, growNativeCivilization } from '../src/lib/native-civilization';
import { enableSystems, enableLiving } from '../src/lib/native-systems';
import { POLITY } from '../src/lib/native-polity';
import { SURPLUS } from '../src/lib/native-kinship';
import { complexityOf, leaningsOf } from '../src/lib/native-complexity';
const a = process.argv.slice(2), seed = Number(a.find(x => /^\d+$/.test(x)) ?? 15), arg = (k: string, d: number) => Number(a[a.indexOf(k) + 1] ?? d) || d, step = arg('--step', 1024), to = arg('--to', 8192);
enableSystems(); if (a.includes('--living')) enableLiving(); if (a.includes('--surplus')) SURPLUS.on = true; if (a.includes('--tiers')) POLITY.TIERS = true;
let w = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed } as any, true)); const t0 = Date.now(); let head = false;
for (let t = step; t <= to; t += step) {
  w = growNativeCivilization(w, step, false); const d = complexityOf(w);
  if (!head) { console.log('tick   s  ' + d.map(x => x.id.slice(0, 5).padEnd(6)).join('')); head = true; }
  console.log(`${String(w.ticks).padEnd(6)} ${((Date.now() - t0) / 1000).toFixed(0).padStart(3)}  ` + d.map(x => `${x.has ? x.level : '·'}:${String(x.value).slice(0, 3)}`.padEnd(6)).join('') + ' | ' + leaningsOf(w).slice(0, 3).map(l => `${l.id} ${l.weight.toFixed(1)}`).join(', '));
}
