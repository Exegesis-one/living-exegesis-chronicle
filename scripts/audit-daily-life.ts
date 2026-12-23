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
import { LEAN } from '../src/lib/native-day-lean';
import { LOCI, express } from '../src/lib/native-temperament';
import { desiresOf, leadOf } from '../src/lib/native-desire';

const seed = Number(process.argv[2] ?? 23), ticks = Number(process.argv[3] ?? 2000);
enableSystems(); DAYS.on = true;
// LAYERS=1 also switches on the disposition layers that bend each person's day (all default off).
if (process.env.LAYERS) for (const l of [TEMPER, PERSONA, ATTUNE, TRAITS, HABIT, CALLING]) l.on = true; if (process.env.NOPLACE) LEAN.place = false; // ablation: genes alone, place does not change how much a locus matters
if (process.argv[4]) Object.assign(DAYS, JSON.parse(process.argv[4]));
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

// Does each locus cause what the engine says it should? Correlation (across people) of the locus as expressed with each kind's share of the day.
const corr = (a: number[], b: number[]) => { const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let c = 0, va = 0, vb = 0; for (let i = 0; i < n; i++) { c += (a[i]! - ma) * (b[i]! - mb); va += (a[i]! - ma) ** 2; vb += (b[i]! - mb) ** 2; } return va && vb ? c / Math.sqrt(va * vb) : 0; };
const share = (p: (typeof alive)[number], k: string) => { const ds = p.days ?? {}, t = Object.values(ds).reduce((a, b) => a + b, 0) || 1; return (ds[k] ?? 0) / t; };
console.log('\nlocus x kind correlation (rows loci, cols kinds):\n' + ' '.repeat(12) + KINDS.map(k => k.slice(0, 4).padStart(6)).join(''));
for (const l of LOCI) console.log(l.padEnd(12) + KINDS.map(k => corr(alive.map(p => express(w, p, l)), alive.map(p => share(p, k))).toFixed(2).padStart(6)).join(''));
