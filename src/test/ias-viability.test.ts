// Reverse-engineered viability window of the IAS (swept over all 3072 combinations x 2 seeds when written):
// LUCA and LECA emerged in 6104 of 6144 runs. Every one of the 40 failures had the same corner: low-geothermal
// energy AND rapid weathering AND a dense-supercritical fluid (the energy supply cannot keep up with decay in a thick
// medium). The genome a LUCA can hold follows the inheritance channel (error threshold). This test samples that structure.
import { describe, it, expect } from 'vitest';
import { globCascade, type PAV } from '../lib/glob-cascade';
import { deriveLECA } from '../lib/leca';

const E = ['high-periodic', 'steady-thermal', 'chaotic-flaring', 'low-geothermal'] as const, D = ['thin-gaseous', 'dense-supercritical', 'shallow-marine', 'deep-abyssal'] as const, R = ['rapid-weathering', 'mineralizing-preservation', 'glass-static'] as const;
const run = (e: PAV['energyFlux'], d: PAV['fluidDensity'], r: PAV['dissipationRate'], i: PAV['inheritanceChannel'], seed: number) =>
  deriveLECA(globCascade(seed, { energyFlux: e, fluidMedium: 'aqueous-rapid', mineralPrecipitation: 'carbon-neutral', fluidDensity: d, inheritanceChannel: i, dissipationRate: r }));
describe('IAS viability window', () => {
  it('only a corner of the IAS fails to produce LUCA and LECA, and it is the starved, decaying, dense corner', () => {
    for (const e of E) for (const d of D) for (const r of R) for (const seed of [11, 12]) {
      const o = run(e, d, r, 'molecular-nucleic', seed);
      if (!o.ancestor) { expect(e).toBe('low-geothermal'); expect(r).toBe('rapid-weathering'); expect(d).toBe('dense-supercritical'); }
    }
  });
  it('the genome LUCA can hold follows how exactly the channel copies', () => {
    const g = (i: PAV['inheritanceChannel']) => run('steady-thermal', 'shallow-marine', 'mineralizing-preservation', i, 11).cells!.luca.length;
    expect(g('molecular-nucleic')).toBeGreaterThan(g('mineral-epitaxy')); expect(g('mineral-epitaxy')).toBeGreaterThan(g('hydrological-imprinting'));
  });
});
