// What does the opening cascade hand to biology, and how much of it varies by seed alone vs by IAS? bun scripts/audit-cascade.ts
import { globCascade, type PAV } from '../src/lib/glob-cascade';
const E = ['high-periodic', 'steady-thermal', 'chaotic-flaring', 'low-geothermal'] as const, M = ['aqueous-rapid', 'viscous-hydrocarbon', 'ammoniacal', 'vapor-sparse'] as const, R = ['carbon-neutral', 'silica-heavy', 'ferrous-alkaline', 'evaporite-brine'] as const, D = ['thin-gaseous', 'dense-supercritical', 'shallow-marine', 'deep-abyssal'] as const, I = ['molecular-nucleic', 'mineral-epitaxy', 'hydrological-imprinting', 'symbiotic-inoculation'] as const, X = ['rapid-weathering', 'mineralizing-preservation', 'glass-static'] as const;
const mean = (a: number[]) => a.reduce((p, q) => p + q, 0) / a.length, sd = (a: number[]) => Math.sqrt(mean(a.map(x => (x - mean(a)) ** 2)));
const pav = (e: number, m: number, r: number, d: number, i: number, x: number): PAV => ({ energyFlux: E[e % 4]!, fluidMedium: M[m % 4]!, mineralPrecipitation: R[r % 4]!, fluidDensity: D[d % 4]!, inheritanceChannel: I[i % 4]!, dissipationRate: X[x % 3]! });
const out = (c: ReturnType<typeof globCascade>) => ({ mass: c.bioSeed.mass, heat: c.bioSeed.heat / c.bioSeed.mass, spin: Math.abs(c.bioSeed.spin) / c.bioSeed.mass, held: c.bioSeed.held, density: c.bioSeed.density, visc: c.bioSeed.viscosity, rounds: c.rounds.length, rej: c.rejected.length });
const keys = ['mass', 'heat', 'spin', 'held', 'density', 'visc', 'rounds', 'rej'] as const;
// A: same IAS, 60 seeds
const A = Array.from({ length: 60 }, (_, s) => out(globCascade(s + 1, pav(0, 0, 0, 0, 0, 0))));
// B: one seed, 60 different IAS
const B = Array.from({ length: 60 }, (_, k) => out(globCascade(7, pav(k, k >> 2, k >> 4, k * 3, k >> 1, k))));
// C: both vary
const C = Array.from({ length: 60 }, (_, k) => out(globCascade(k + 1, pav(k, k >> 2, k >> 4, k * 3, k >> 1, k))));
const row = (L: typeof A) => Object.fromEntries(keys.map(k => [k, +sd(L.map(x => x[k])).toFixed(3)]));
console.log('sd across 60 seeds, same IAS:', JSON.stringify(row(A)));
console.log('sd across 60 IAS, one seed :', JSON.stringify(row(B)));
console.log('sd both vary               :', JSON.stringify(row(C)));
console.log('means (A):', JSON.stringify(Object.fromEntries(keys.map(k => [k, +mean(A.map(x => x[k])).toFixed(3)]))));
