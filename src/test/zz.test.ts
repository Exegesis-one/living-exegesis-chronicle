import { test } from 'vitest';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { foundNativeCivilization, nativeReadiness, stepNativeCivilization } from '@/lib/native-civilization';
test('r', () => { for (const seed of [23, 42, 777, 2026, 5, 9]) { let st = foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true));
  for (let i=0;i<2048&&!nativeReadiness(st).ready;i++) st=stepNativeCivilization(st); console.log('R', seed, JSON.stringify(nativeReadiness(st).reasons), st.people.length, st.sites.length); } }, 200000);
