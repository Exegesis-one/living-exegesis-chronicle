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
    for (const seed of [42, 777, 2026]) expect(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true).radiation.sapientId).toBeDefined();
  }, 60000);
  test('at least 55 of 60 surveyed worlds reach sapience', () => {
    let ok = 0;
    for (let s = 1; s <= 60; s++) if (buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: s * 7919 }, true).radiation.sapientId) ok++;
    expect(ok).toBeGreaterThanOrEqual(55);
  }, 120000);
});
