import type { NativeCivilization } from './native-civilization';
import { migrateWorld } from './world-migrate';
import { ensureEarth } from './native-earth';

/** Pre-baked worlds shipped under /worlds/ (see scripts/bake-worlds.ts). Fetched one at a time, never bundled. */
export type WorldManifest = { canonicalSeed: number; seeds: { seed: number; ticks: number; people: number; file: string; sizeBytes: number }[] };

let manifest: Promise<WorldManifest | null> | undefined;
export function loadWorldManifest() {
  return manifest ??= fetch('/worlds/manifest.json').then(r => r.ok ? r.json() as Promise<WorldManifest> : null).catch(() => null);
}

/** Tier 2: stream-decompress a baked snapshot; null when this seed is not baked or the fetch fails (caller falls back to the worker). */
export async function fetchStaticWorld(seed: number, onProgress?: (ratio: number) => void): Promise<NativeCivilization | null> {
  try {
    const entry = (await loadWorldManifest())?.seeds.find(s => s.seed === seed);
    if (!entry || typeof DecompressionStream === 'undefined') return null;
    const res = await fetch(`/worlds/${entry.file}`);
    if (!res.ok || !res.body) return null;
    let loaded = 0;
    const track = new TransformStream<Uint8Array, Uint8Array>({ transform(chunk, c) { loaded += chunk.length; onProgress?.(Math.min(1, loaded / entry.sizeBytes)); c.enqueue(chunk); } });
    const text = await new Response(res.body.pipeThrough(track).pipeThrough(new DecompressionStream('gzip') as unknown as TransformStream<Uint8Array, Uint8Array>)).text();
    const world = migrateWorld<NativeCivilization>(JSON.parse(text));
    if (world) await ensureEarth(world);
    return world && world.descent?.seed === seed ? world : null;
  } catch { return null; }
}
