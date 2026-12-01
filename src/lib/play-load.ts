import type { PlayPack } from './play-pack';
import { unpackWorld } from './world-pack';
import type { NativeCivilization } from './native-civilization';
import { ensureEarth } from './native-earth';

/** The light opening file baked beside a world (scripts/bake-play.ts): the game screen opens from it at once. Null when this seed has none, so the caller falls back to the full world. */
export async function fetchPlayPack(seed: number): Promise<PlayPack | null> {
  try {
    if (typeof DecompressionStream === 'undefined') return null;
    const r = await fetch(`/worlds/seed-${seed}.play`); if (!r.ok || !r.body) return null;
    const pk = JSON.parse(await new Response(r.body.pipeThrough(new DecompressionStream('gzip') as unknown as TransformStream<Uint8Array, Uint8Array>)).text()) as PlayPack;
    pk.world = unpackWorld(pk.world as NativeCivilization & { flora?: unknown });
    await ensureEarth(pk.world);
    return pk.world?.descent?.seed === seed ? pk : null;
  } catch { return null; }
}
