/** Instrumentation only. What do people do with their days, with whom, and where, when nothing about it is hand-written?
 *  Runs the real engine (all systems on, daily acts on) and reads back each person's own state: day-act shares, occupation,
 *  leading desire, who they are warmest toward. Run: npx tsx scripts/audit-daily-life.ts [seed] [ticks]  (LAYERS=1 for disposition layers) [DAYSCFG json]. Writes nothing. */
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { foundNativeCivilization, growNativeCivilization } from '../src/lib/native-civilization';
import { enableSystems } from '../src/lib/native-systems';
import { DAYS, DSTATS, KINDS } from '../src/lib/native-days';
import { TEMPER } from '../src/lib/native-temper';
import { PERSONA } from '../src/lib/native-persona';
import { ATTUNE } from '../src/lib/native-attune';
import { TRAITS } from '../src/lib/native-traits';
import { HABIT } from '../src/lib/native-habit';
import { CALLING } from '../src/lib/native-calling';
import { occupationOf } from '../src/lib/native-works';
import { desiresOf, leadOf } from '../src/lib/native-desire';

const seed = Number(process.argv[2] ?? 23), ticks = Number(process.argv[3] ?? 2000);
enableSystems(); DAYS.on = true;
// LAYERS=1 also switches on the disposition layers that bend each person's day (all default off).
if (process.env.LAYERS) for (const l of [TEMPER, PERSONA, ATTUNE, TRAITS, HABIT, CALLING]) l.on = true; if (process.argv[4]) Object.assign(DAYS, JSON.parse(process.argv[4]));
const w = growNativeCivilization(foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true)), ticks, false);
const alive = w.people.filter(p => p.diedAt === undefined);
const pct = (n: number, t: number) => `${Math.round(100 * n / (t || 1))}`.padStart(3);
console.log(`seed ${seed}, ${ticks} ticks, ${alive.length} alive; acts ${DSTATS.acts}, greets ${DSTATS.greets}, gifts ${DSTATS.gifts}, swaps ${DSTATS.swapped.toFixed(2)}`);
console.log('population share by kind:', Object.fromEntries(KINDS.map(k => [k, pct(DSTATS.byKind[k] ?? 0, DSTATS.acts)])));
console.log(`\n${'person'.padEnd(10)} ${'occupation'.padEnd(10)} ${'desire'.padEnd(8)} ${KINDS.map(k => k.slice(0, 4).padStart(4)).join('')}  warmest toward`);
for (const p of alive.slice(0, 40)) {
  const ds = p.days ?? {}, tot = Object.values(ds).reduce((a, b) => a + b, 0);
  const here = alive.filter(q => q.siteId === p.siteId && q.id !== p.id), lead = leadOf(p, desiresOf(w, p, here, alive));
  const warm = here.map(q => [q.id, (w.affinity ?? {})[`${p.id}>${q.id}`] ?? 0] as const).filter(([, a]) => a > 0).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([id, a]) => `${id}(${a.toFixed(2)})`).join(' ');
  console.log(`${p.id.slice(0, 10).padEnd(10)} ${occupationOf(p).slice(0, 10).padEnd(10)} ${lead.padEnd(8)} ${KINDS.map(k => pct(ds[k] ?? 0, tot).padStart(4)).join('')}  ${warm}`);
}
const spread = KINDS.map(k => { const xs = alive.map(p => { const ds = p.days ?? {}, t = Object.values(ds).reduce((a, b) => a + b, 0) || 1; return (ds[k] ?? 0) / t; }), m = xs.reduce((a, b) => a + b, 0) / (xs.length || 1); return [k, +Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length || 1)).toFixed(3)]; });
console.log('\nbetween-person spread (sd of each kind\'s share; near 0 = everyone alike):', Object.fromEntries(spread));
