import { describe, expect, it } from 'vitest';
import { matingOf } from '@/lib/mating-strategy';
import type { OrganismTraits } from '@/lib/descent-types';

const t = (o: Partial<OrganismTraits> = {}): OrganismTraits => ({ harvest: .3, ingestion: .5, mobility: .6, branching: .4, cohesion: .3, sensing: .7, memory: .2, manipulation: .2, flexibility: .3, size: .4, ...o });
const lit = { energyFlux: 'steady-thermal', fluidMedium: 'aqueous-rapid', fluidDensity: 'thin-gaseous', dissipationRate: 'rapid-weathering' } as const;
const dark = { ...lit, energyFlux: 'low-geothermal' } as const;

describe('ecological mating strategies', () => {
  it('sighted courtship only where the world has light', () => {
    expect(matingOf(t(), 'ingestor', lit).channel).toBe('sight');
    expect(matingOf(t(), 'ingestor', dark).channel).not.toBe('sight');
  });
  it('sessile makers bud, broadcast in dense media, or need a carrier in thin air', () => {
    expect(matingOf(t({ mobility: .05, branching: .6, cohesion: .4 }), 'harvester', lit).mode).toBe('budding');
    expect(matingOf(t({ mobility: .05, branching: .1 }), 'harvester', { ...lit, fluidDensity: 'shallow-marine' }).mode).toBe('broadcast');
    expect(matingOf(t({ mobility: .05, branching: .1 }), 'harvester', lit).mode).toBe('vector');
  });
  it('the same display costs more in a low-energy world', () => {
    const sea = { ...lit, fluidDensity: 'shallow-marine' } as const, poor = { ...sea, energyFlux: 'low-geothermal' } as const;
    const gain = (w: typeof sea | typeof poor) => matingOf(t({ branching: .9 }), 'ingestor', w).term - matingOf(t({ branching: .1 }), 'ingestor', w).term;
    expect(gain(poor)).toBeLessThan(gain(sea));
  });
  it('a daughter keeps its ancestor origin id while the mode and channel persist', () => {
    const parent = matingOf(t(), 'ingestor', lit, undefined, 'life:1');
    expect(matingOf(t({ sensing: .72 }), 'ingestor', lit, parent, 'life:9').since).toBe('life:1');
    expect(matingOf(t({ memory: .9, cohesion: .9 }), 'ingestor', lit, parent, 'life:9').since).toBe('life:9');
  });
});
