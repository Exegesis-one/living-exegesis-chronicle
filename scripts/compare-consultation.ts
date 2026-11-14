/** Instrumentation: run one mode per fresh process, using the actual engine, no copied simulator. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { emptyAmnesiac } from '../src/lib/amnesiac';
import { buildEvolutionaryWorld } from '../src/lib/evolutionary-world';
import { foundNativeCivilization, growNativeCivilization } from '../src/lib/native-civilization';
import { consultationRunReport } from '../src/lib/consultation-metrics';
const mode = process.argv[2] === 'index' ? 'index' : 'brownian';
const initial = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: 23 }, true));
// Prior to routing wiring this is simply the unmodified baseline. Afterwards the explicit mode selects the same loop.
const world = growNativeCivilization({ ...initial, routingMode: mode }, 5000, false);
const report = { ...consultationRunReport(world), initialFingerprint: JSON.stringify({ people: initial.people, sites: initial.sites, episodes: initial.episodes }),
  births: world.people.filter(p => p.bornAt !== undefined).length, living: world.people.filter(p => p.diedAt === undefined).length };
mkdirSync('.lovable', { recursive: true });
writeFileSync(`.lovable/consultation-${mode}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ mode, ticks: world.ticks, contacts: report.final.contacts, gini: report.final.routingGini, births: report.births, living: report.living, deaths: report.deaths.length }));