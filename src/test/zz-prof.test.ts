import { it } from 'vitest';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { foundNativeCivilization, growUntilReady } from '@/lib/native-civilization';
it('prof', () => {
  for (const seed of [11, 23]) {
    const s = { ...emptyAmnesiac(), worldSeed: seed } as never;
    let t = Date.now(); const d = buildEvolutionaryWorld(s, true as never);
    console.log(seed, 'build', Date.now() - t, 'nodes', d.radiation.nodes.length, 'sapient', d.radiation.sapientId, 'body', !!d.body);
    t = Date.now(); const w = growUntilReady(foundNativeCivilization(d), 24000); console.log(seed, 'grow', Date.now() - t, 'ticks', w.ticks, 'people', w.people.length);
  }
}, 590000);
