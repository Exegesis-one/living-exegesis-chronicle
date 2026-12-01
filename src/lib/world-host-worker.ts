import { canEnterNativeWorld, growNativeCivilization, nativeReadiness, type NativeCivilization } from './native-civilization';
import { enableSystems, enableLiving } from './native-systems';
import { clearNativeWorld, loadNativeWorld, saveNativeWorld } from './native-storage';
import { fetchStaticWorld } from './static-worlds';
import { mapSnapshot } from './native-map';
import { chunkWorld, type Chunk } from './world-chunks';
// The world lives here. Reading the saved copy, fetching a baked one, growing it, saving it: none of it happens on the page. The page gets it back in small pieces (world-chunks.ts).
let held: NativeCivilization | undefined;
type In = { type: 'open'; seed: number | null; fallback: number } | { type: 'init'; world: NativeCivilization } | { type: 'advance'; ticks?: number } | { type: 'enter' } | { type: 'clear' } | { type: 'map' };
// Pieces go over in messages of about 150 KB each (one page task to parse each), not one message per piece.
const send = (w: NativeCivilization, head: Record<string, unknown>) => {
  self.postMessage({ ...head, type: 'begin' });
  let batch: Chunk[] = [], size = 0;
  for (const c of chunkWorld(w)) { batch.push(c); size += (c.json?.length ?? 0) + 40; if (size > 150_000) { self.postMessage({ type: 'chunks', chunks: batch }); batch = []; size = 0; } }
  if (batch.length) self.postMessage({ type: 'chunks', chunks: batch });
  self.postMessage({ type: 'done' });
};
self.onmessage = async (event: MessageEvent<In>) => {
  const m = event.data;
  try {
    if (m.type === 'init') { held = m.world; self.postMessage({ type: 'ready' }); return; }
    if (m.type === 'map') { if (!held) { self.postMessage({ type: 'error' }); return; } self.postMessage({ type: 'map', map: mapSnapshot(held) }); return; }
    if (m.type === 'clear') { held = undefined; await clearNativeWorld().catch(() => {}); self.postMessage({ type: 'cleared' }); return; }
    if (m.type === 'enter') { if (!held) { self.postMessage({ type: 'error' }); return; } held = { ...held, replayComplete: true }; await saveNativeWorld(held); self.postMessage({ type: 'entered' }); return; }
    if (m.type === 'advance') {
      if (!held) { self.postMessage({ type: 'error' }); return; }
      if (held.systems) enableSystems(); if (held.systems === 'living') enableLiving();
      held = growNativeCivilization(held, m.ticks ?? 100, false);
      // The page gets the new history first; writing it to disk (tens of MB) happens after, and a failure is reported afterwards.
      send(held, { saved: true }); const keep = held; saveNativeWorld(keep).catch(() => self.postMessage({ type: 'saveFailed' })); return;
    }
    // open: the saved world if it is the wanted seed and can be entered; else a baked one; else nothing (the page falls back to generating).
    const saved = await loadNativeWorld().catch(() => null), wanted = m.seed ?? saved?.descent.seed ?? m.fallback;
    const keep = saved && saved.descent.seed === wanted ? saved : null;
    if (keep && canEnterNativeWorld(keep)) { held = keep; send(keep, { source: 'saved' }); return; }
    if (!keep || !keep.people.length) {
      const baked = await fetchStaticWorld(wanted, r => self.postMessage({ type: 'progress', ratio: r }));
      // A baked world can be fetched again, so opening one writes nothing; it is saved only once it changes (enter, advance).
      if (baked && nativeReadiness(baked).ready) { held = baked; send(baked, { source: 'baked' }); return; }
      // Fetched and checked here already: tell the page, so it does not fetch and parse the same file again on its own thread.
      if (baked) { self.postMessage({ type: 'none', unready: true }); return; }
    }
    self.postMessage({ type: 'none' });
  } catch { self.postMessage({ type: 'error' }); }
};
