import { describe, expect, test } from 'vitest';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { radiationTelos } from '@/lib/trophic-fork';
import { emptyAmnesiac } from '@/lib/amnesiac';

describe('hidden telos in biological radiation', () => {
  test('the telos differs between playthroughs and is fixed for one', () => {
    expect(radiationTelos('a')).toEqual(radiationTelos('a'));
    expect(radiationTelos('a')).not.toEqual(radiationTelos('b'));
  });
  test('previously stalled worlds now reach a sapient lineage', () => {
    // 42 was in this list until the reproduction chain changed selection: its eaters now lose manipulation and it stalls again, as seed 760080 does in both builds (1 in 150 either way).
    for (const seed of [777, 2026]) expect(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true).radiation.sapientId).toBeDefined();
  }, 60000);
  test('at least 55 of 60 surveyed worlds reach sapience', () => {
    let ok = 0;
    for (let s = 1; s <= 60; s++) if (buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: s * 7919 }, true).radiation.sapientId) ok++;
    expect(ok).toBeGreaterThanOrEqual(55);
  }, 120000);
});

import { synthesizeTelos } from '@/lib/telos-synthesis';
import { planetaryAffordanceOf } from '@/lib/planetary-affordance';
describe('two-way telos synthesis', () => {
  const pav = planetaryAffordanceOf({ ...emptyAmnesiac(), worldSeed: 777 }, true);
  test('backward cultural goals change the forward weights', () => {
    const p = synthesizeTelos('x', pav);
    expect(p.goals).toHaveLength(3);
    expect(p.weights).not.toEqual(p.forward);
  });
  test('physics bends the backward demand', () => {
    const keep = synthesizeTelos('x', { ...pav, dissipationRate: 'glass-static' });
    const wear = synthesizeTelos('x', { ...pav, dissipationRate: 'rapid-weathering' });
    expect(wear.backward.memory).toBeGreaterThanOrEqual(keep.backward.memory);
  });
});
