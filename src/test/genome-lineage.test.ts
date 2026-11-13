import '../lib/sapient-body';
import { describe, expect, it } from 'vitest';
import { buildEvolutionaryWorld } from '../lib/evolutionary-world';
import { express } from '../lib/genome-lineage';
import { organismArt } from '../lib/organism-art';
import { paletteOf, lineageColor } from '../lib/world-palette';
import { planetaryAffordanceOf } from '../lib/planetary-affordance';

describe('genome-lineage', () => {
  it('traits are the clamped sum of genes for standing lineages, and genes change by recorded events', () => {
    const w = buildEvolutionaryWorld({ worldSeed: 11 } as never, true);
    const standing = w.radiation.nodes.filter(n => n.extinctAt === undefined && n.genome);
    expect(standing.length).toBeGreaterThan(3);
    for (const n of standing.filter(x => x.niche !== 'virus')) {
      const sum = express(n.genome!, Object.keys(n.traits) as never);
      for (const k of Object.keys(n.traits) as (keyof typeof n.traits)[]) expect(Math.abs(sum[k] - n.traits[k])).toBeLessThan(1e-9);
    }
    expect(w.radiation.nodes.some(n => n.event && n.event.kind !== 'tune')).toBe(true);
    expect(w.radiation.records.some(r => r.id.startsWith('gene-event:'))).toBe(true);
  });
  it('draws every lineage and colours worlds from their IAS', () => {
    const w = buildEvolutionaryWorld({ worldSeed: 11 } as never, true);
    for (const n of w.radiation.nodes.slice(0, 40)) { expect(organismArt(n).length).toBeGreaterThan(0); expect(lineageColor(n).stroke).toContain('oklch'); }
    const a = paletteOf(planetaryAffordanceOf({ worldSeed: 1 } as never, true)), b = paletteOf(planetaryAffordanceOf({ worldSeed: 2 } as never, true));
    expect(a.ground.join()).not.toBe(b.ground.join());
  });
});
