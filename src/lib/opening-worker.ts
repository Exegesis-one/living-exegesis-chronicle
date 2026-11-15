import { buildEvolutionaryWorld } from './evolutionary-world';
import { emptyAmnesiac } from './amnesiac';
import { foundNativeCivilization, growNativeCivilization, nativeReadiness, nativeOntology, type NativeCivilization } from './native-civilization';

// Browser worker only: generation never blocks the persistent illustrated world.
self.onmessage = (event: MessageEvent<{ seed: number; existing: NativeCivilization | null }>) => {
  try {
    const { seed, existing } = event.data;
    let world = existing ?? foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true));
    self.postMessage({ kind: 'initial', world });
    if (!world.descent.faults.length) {
      for (let done = 0; done < 24000; done += 512) {
        if (world.ticks >= 4000 && nativeReadiness(world, { quick: true }).ready) break;
        const next = growNativeCivilization(world, 512, false);
        if (next === world) break;
        world = next;
        self.postMessage({ kind: 'progress', progress: 0.35 + Math.min(0.6, Math.sqrt(done / 24000) * 0.6) });
      }
    }
    world.ontology = nativeOntology(world);
    self.postMessage({ kind: 'complete', world });
  } catch {
    self.postMessage({ kind: 'error' });
  }
};