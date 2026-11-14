// Instrumentation only: developmental module DAG telemetry across contrasting PAVs.
// Writes .lovable/developmental-basins-audit.json.
import { writeFileSync } from 'fs';
import { runDevelopment } from '../src/lib/developmental-routing';
import { devTelemetry, moduleTraffic, jsd } from '../src/lib/developmental-telemetry';
import type { PlanetaryAffordanceVector } from '../src/lib/planetary-affordance';
const base = { citations: {} } as any;
const WORLDS: Record<string, PlanetaryAffordanceVector> = {
  'thin-gas/silica': { ...base, energyFlux: 'high-periodic', fluidMedium: 'aqueous-rapid', mineralPrecipitation: 'silica-heavy', fluidDensity: 'thin-gaseous', inheritanceChannel: 'molecular-nucleic', dissipationRate: 'mineralizing-preservation' },
  'abyss/ferrous': { ...base, energyFlux: 'low-geothermal', fluidMedium: 'ammoniacal', mineralPrecipitation: 'ferrous-alkaline', fluidDensity: 'deep-abyssal', inheritanceChannel: 'mineral-epitaxy', dissipationRate: 'glass-static' },
  'shallow/carbon': { ...base, energyFlux: 'steady-thermal', fluidMedium: 'aqueous-rapid', mineralPrecipitation: 'carbon-neutral', fluidDensity: 'shallow-marine', inheritanceChannel: 'molecular-nucleic', dissipationRate: 'rapid-weathering' },
  'supercrit/hydrocarbon': { ...base, energyFlux: 'chaotic-flaring', fluidMedium: 'viscous-hydrocarbon', mineralPrecipitation: 'evaporite-brine', fluidDensity: 'dense-supercritical', inheritanceChannel: 'symbiotic-inoculation', dissipationRate: 'rapid-weathering' },
};
const SEEDS = [1, 2, 3, 23, 99];
const out: any = { worlds: {}, separation: {} }; const traffic: Record<string, Record<string, number>> = {}; let traversals = 0;
for (const [name, pav] of Object.entries(WORLDS)) {
  const runs = SEEDS.map(s => runDevelopment(pav, s, 400, { crowding: Number(process.env.CROWDING ?? 0) }));
  traversals += runs.reduce((a, r) => a + r.lineages.length, 0);
  out.worlds[name] = runs.map((r, i) => ({ seed: SEEDS[i], ...devTelemetry(r) }));
  const merged: Record<string, number> = {}; runs.forEach(r => { for (const [k, v] of Object.entries(moduleTraffic(r))) merged[k] = (merged[k] ?? 0) + v / runs.length; });
  traffic[name] = merged;
  // within-world seed spread, as the noise floor for separation
  out.worlds[name + ' (seed-JSD mean)'] = +(runs.slice(1).reduce((a, r) => a + jsd(moduleTraffic(runs[0]), moduleTraffic(r)), 0) / (runs.length - 1)).toFixed(4);
}
const names = Object.keys(traffic);
for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) out.separation[`${names[i]} vs ${names[j]}`] = +jsd(traffic[names[i]], traffic[names[j]]).toFixed(4);
out.traversals = traversals;
writeFileSync(`.lovable/developmental-basins-audit${process.env.CROWDING ? '-crowding' + process.env.CROWDING : ''}.json`, JSON.stringify(out, null, 2));
for (const [n, v] of Object.entries(out.worlds)) {
  if (!Array.isArray(v)) { console.log(n, v); continue; }
  for (const t of v as any[]) console.log(n, t.seed, `clades=${t.surviving_clades} basins=${t.basinCount}/${t.basinsEverSeen} Hn=${t.basinEntropyNorm.toFixed(2)} escape=${t.escapeRate.toFixed(3)} persist=${t.persistentBasins} conv=${t.convergentAttractors} maxShare=${t.maxTierShare.toFixed(2)}`, JSON.stringify(Object.values(t.dominantPerTier).map((d: any) => d.module + '@' + d.share)));
}
console.log(out.separation, 'traversals', traversals);
