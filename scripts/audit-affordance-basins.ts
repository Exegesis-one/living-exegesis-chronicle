// Instrumentation only: 1,000 random PAV worlds x developmental traversals -> civilization signatures.
// Measures basin spread, humanoid share, PAV separation and contact regimes. Writes .lovable/affordance-audit.json.
import { writeFileSync } from 'node:fs';
import { traverse } from '../src/lib/developmental-routing';
import { signatureOf, evaluateContact, type CivilizationSignature } from '../src/lib/civilization-affordance';
import { rng } from '../src/lib/library';
const O = { energyFlux: ['high-periodic', 'steady-thermal', 'chaotic-flaring', 'low-geothermal'], fluidMedium: ['aqueous-rapid', 'viscous-hydrocarbon', 'ammoniacal', 'vapor-sparse'], mineralPrecipitation: ['carbon-neutral', 'silica-heavy', 'ferrous-alkaline', 'evaporite-brine'], fluidDensity: ['thin-gaseous', 'dense-supercritical', 'shallow-marine', 'deep-abyssal'], inheritanceChannel: ['molecular-nucleic', 'mineral-epitaxy', 'hydrological-imprinting', 'symbiotic-inoculation'], dissipationRate: ['rapid-weathering', 'mineralizing-preservation', 'glass-static'] } as const;
const r = rng(23); const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)]!;
const basins: Record<string, number> = {}, regimes: Record<string, number> = {}, byDensity: Record<string, Record<string, number>> = {};
const sigs: CivilizationSignature[] = [];
for (let w = 0; w < 1000; w++) {
  const pav = Object.fromEntries(Object.entries(O).map(([k, v]) => [k, pick(v)])) as any;
  for (let i = 0; i < 10; i++) {
    const s = signatureOf(traverse({}, pav, r).path, pav); sigs.push(s);
    basins[s.basin] = (basins[s.basin] ?? 0) + 1;
    (byDensity[pav.fluidDensity] ??= {})[s.basin] = (byDensity[pav.fluidDensity][s.basin] ?? 0) + 1;
  }
}
for (let i = 0; i < 5000; i++) { const c = evaluateContact(pick(sigs).vector, pick(sigs).vector); regimes[c.regime] = (regimes[c.regime] ?? 0) + 1; }
const n = sigs.length, shares = Object.values(basins).map(x => x / n);
const out = { organisms: n, basins, maxBasinShare: Math.max(...shares), entropyBits: -shares.reduce((a, p) => a + p * Math.log2(p), 0), humanoidShare: (basins['balanced-tool-weaver'] ?? 0) / n, byDensity, contactRegimes: regimes };
writeFileSync('.lovable/affordance-audit.json', JSON.stringify(out, null, 2)); console.log(JSON.stringify(out, null, 2));
