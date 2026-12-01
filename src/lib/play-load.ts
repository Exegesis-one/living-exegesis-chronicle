import type { PlayPack } from './play-pack';
import { unpackWorld } from './world-pack';
import type { NativeCivilization } from './native-civilization';
import { ensureEarth } from './native-earth';
import { WorldBuilder, type Chunk } from './world-chunks';

/** The light opening file baked beside a world (scripts/bake-play.ts): the game screen opens from it at once. Null when this seed has none, so the caller falls back to the full world.
 *  Fetch, decompress and parse happen in play-pack-worker.ts; the page only reassembles small pieces, one short task each. */
export function fetchPlayPack(seed: number, onProgress?: (ratio: number) => void): Promise<PlayPack | null> {
  return new Promise(resolve => {
    let worker: Worker;
    try { worker = new Worker(new URL('./play-pack-worker.ts', import.meta.url), { type: 'module' }); } catch { resolve(null); return; }
    let builder: WorldBuilder | null = null;
    const end = (v: PlayPack | null) => { worker.terminate(); resolve(v); };
    worker.onerror = () => end(null);
    worker.onmessage = (e: MessageEvent<{ type: string; ratio?: number; chunks?: Chunk[] }>) => {
      const o = e.data;
      if (o.type === 'progress') onProgress?.(o.ratio ?? 0);
      else if (o.type === 'begin') builder = new WorldBuilder();
      else if (o.type === 'chunks' && builder && o.chunks) for (const c of o.chunks) builder.add(c);
      else if (o.type === 'done' && builder) {
        const pk = builder.result<PlayPack>(); worker.terminate();
        // Typed arrays cannot travel as JSON pieces, so the (short) unpacking into them stays here.
        setTimeout(() => {
          try { pk.world = unpackWorld(pk.world as NativeCivilization & { flora?: unknown }); }
          catch { resolve(null); return; }
          ensureEarth(pk.world).then(() => resolve(pk.world?.descent?.seed === seed ? pk : null), () => resolve(null));
        }, 0);
      } else if (o.type === 'none') end(null);
    };
    worker.postMessage({ seed });
  });
}
