import { seedWatershed, territoryOf, type CoarseIn, type Territory } from './native-territory';
import { unpackView } from './view-pack';
// The baked view pack for a world (scripts/bake-view.ts), fetched once and kept; null if this world has none (it then falls back to the worker).
const packs = new Map<number, Promise<Territory | null>>();
export function viewPack(seed: number): Promise<Territory | null> {
  const hit = packs.get(seed); if (hit) return hit;
  const job = (async () => {
    if (typeof DecompressionStream === 'undefined') return null;
    const r = await fetch(`/worlds/view-${seed}.bin`); if (!r.ok || !r.body) return null;
    return unpackView(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip') as unknown as TransformStream<Uint8Array, Uint8Array>)).arrayBuffer()));
  })().catch(() => null);
  packs.set(seed, job); return job;
}
/** A crop cut straight from the baked watershed on this thread, or undefined when the world has no pack (the caller then uses the worker). */
export async function cropFromPack(coarse: CoarseIn, seed: number, cx: number, cy: number, span: number): Promise<Territory | undefined> {
  const whole = await viewPack(seed); if (!whole) return undefined;
  seedWatershed(coarse, seed, whole); return territoryOf(coarse, seed, cx, cy, { span, n: span * 12 });
}
