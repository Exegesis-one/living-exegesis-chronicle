import { growNativeCivilization, type NativeCivilization } from './native-civilization';
import { enableSystems } from './native-systems';
import { saveNativeWorld } from './native-storage';
// The world lives here between advances: it is sent once ('init'), then each 'advance' grows it, saves it, and returns it as one JSON string.
// Sending the world object each time cost about 1.7 s of the page's main thread per copy (and again to save it); a string copies fast and parses in under a second.
let held: NativeCivilization | undefined;
type Msg = { type: 'init'; world: NativeCivilization } | { type: 'advance'; ticks?: number } | NativeCivilization;
self.onmessage = async (event: MessageEvent<Msg>) => {
  const m = event.data as { type?: string };
  try {
    if (m.type === 'init') { held = (event.data as { world: NativeCivilization }).world; self.postMessage({ ready: true }); return; }
    if (m.type === 'advance') {
      if (!held) { self.postMessage({ error: true }); return; }
      if (held.systems) enableSystems();
      const next = growNativeCivilization(held, (event.data as { ticks?: number }).ticks ?? 100, false);
      held = next; let saved = true; try { await saveNativeWorld(next); } catch { saved = false; }
      self.postMessage({ json: JSON.stringify(next), saved }); return;
    }
    // Older callers: a bare world in, a world out.
    const w = event.data as NativeCivilization; if (w.systems) enableSystems(); self.postMessage({ world: growNativeCivilization(w, 100, false) });
  } catch { self.postMessage({ error: true }); }
};
