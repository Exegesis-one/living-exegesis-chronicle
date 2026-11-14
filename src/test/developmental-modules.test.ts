import { describe, it, expect } from 'vitest';
import { runDevelopment } from '@/lib/developmental-routing';
import { moduleTraffic, devTelemetry } from '@/lib/developmental-telemetry';
const pav = (o: any) => ({ citations: {}, energyFlux: 'steady-thermal', fluidMedium: 'aqueous-rapid', mineralPrecipitation: 'carbon-neutral', fluidDensity: 'shallow-marine', inheritanceChannel: 'molecular-nucleic', dissipationRate: 'mineralizing-preservation', ...o });
describe('developmental module DAG', () => {
  const thin = runDevelopment(pav({ fluidDensity: 'thin-gaseous' }), 7, 120);
  const abyss = runDevelopment(pav({ fluidDensity: 'deep-abyssal' }), 7, 120);
  it('never realises an unreachable path', () => {
    for (const l of [...thin.lineages, ...abyss.lineages]) {
      const p = new Set(l.path);
      if (p.has('sensing:cephalized')) expect(['organization:radial', 'organization:distributed', 'organization:colonial'].some(m => p.has(m))).toBe(false);
      if (p.has('manipulation:jointed-lever')) expect(p.has('support:hydrostatic')).toBe(false);
    }
  });
  it('is deterministic for a seed', () => {
    expect(runDevelopment(pav({}), 3, 40).lineages.map(l => l.path.join())).toEqual(runDevelopment(pav({}), 3, 40).lineages.map(l => l.path.join()));
  });
  it('PAV redirects traffic: thin gas starves hydrostatic support, deep abyss favours it', () => {
    expect(moduleTraffic(thin)['support:hydrostatic'] ?? 0).toBeLessThan(0.02);
    expect(moduleTraffic(abyss)['support:hydrostatic'] ?? 0).toBeGreaterThan(0.08);
  });
  it('crowding raises surviving basin count over the no-crowding baseline', () => {
    const a = devTelemetry(runDevelopment(pav({}), 11, 200)).basinCount;
    const b = devTelemetry(runDevelopment(pav({}), 11, 200, { crowding: 3 })).basinCount;
    expect(b).toBeGreaterThan(a);
  });
});
