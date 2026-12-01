import type { NativeCivilization } from './native-civilization';
import { WorldBuilder, type Chunk } from './world-chunks';
// The page's side of world-host-worker.ts: one worker for the whole page, holding the current world.
let worker: Worker | undefined, holds: NativeCivilization | null = null;
type Out = { type: string; ratio?: number; chunks?: Chunk[]; source?: string; saved?: boolean; map?: unknown; unready?: boolean };
let lastUnready = false;
/** After `hostOpen` gave nothing: true when the worker did fetch this seed's baked world and found it not ready to enter (so fetching it again on the page is pointless). */
export const hostOpenWasUnready = () => lastUnready;
const failed = new Set<() => void>();
/** Called when a save the worker did after replying did not go through. Returns the way to stop listening. */
export const hostOnSaveFailed = (f: () => void) => { failed.add(f); return () => { failed.delete(f); }; };
const get = () => { if (!worker) { worker = new Worker(new URL('./world-host-worker.ts', import.meta.url), { type: 'module' }); worker.addEventListener('message', (e: MessageEvent<Out>) => { if (e.data.type === 'saveFailed') failed.forEach(f => f()); }); } return worker; };
export const hostHolds = (w: NativeCivilization) => holds === w;
/** Run one request; `onWorld` receives a world rebuilt from pieces (each piece parsed in its own task, so the page's controls keep answering). */
function request<T>(msg: unknown, on?: { progress?: ((r: number) => void) | undefined }, finish?: (o: Out, w: NativeCivilization | null) => T | undefined): Promise<T | null> {
  const w = get();
  return new Promise(resolve => {
    let builder: WorldBuilder | null = null, head: Out = { type: '' };
    const done = (v: T | null) => { w.removeEventListener('message', onMsg); w.removeEventListener('error', onErr); resolve(v); };
    const onErr = () => { worker?.terminate(); worker = undefined; holds = null; done(null); };
    const onMsg = (e: MessageEvent<Out>) => { const o = e.data;
      if (o.type === 'progress') on?.progress?.(o.ratio ?? 0);
      else if (o.type === 'begin') { builder = new WorldBuilder(); head = o; }
      else if (o.type === 'chunks' && builder && o.chunks) for (const c of o.chunks) builder.add(c);
      else if (o.type === 'done' && builder) { const world = builder.result<NativeCivilization>(); holds = world; done(finish?.(head, world) ?? null); }
      else if (o.type === 'none' || o.type === 'error') { lastUnready = o.type === 'none' && !!o.unready; done(null); }
      else if (finish) { const r = finish(o, null); if (r !== undefined) done(r); } };
    w.addEventListener('message', onMsg); w.addEventListener('error', onErr); w.postMessage(msg);
  });
}
export const hostOpen = (seed: number | null, fallback: number, progress?: (r: number) => void) => request<{ world: NativeCivilization; source: string }>({ type: 'open', seed, fallback }, { progress }, (o, w) => w ? { world: w, source: o.source ?? '' } : undefined);
export const hostAdvance = (ticks = 100) => request<{ world: NativeCivilization; saved: boolean }>({ type: 'advance', ticks }, undefined, (o, w) => w ? { world: w, saved: o.saved !== false } : undefined);
export const hostInit = (world: NativeCivilization) => request<boolean>({ type: 'init', world }, undefined, o => o.type === 'ready' ? (holds = world, true) : undefined);
export const hostEnter = (next: NativeCivilization) => request<boolean>({ type: 'enter' }, undefined, o => o.type === 'entered' ? (holds = next, true) : undefined);
export const hostClear = () => request<boolean>({ type: 'clear' }, undefined, o => o.type === 'cleared' ? (holds = null, true) : undefined);
/** The tile map of the world the worker holds (for a world made on this page, which has no baked map file). */
export const hostMap = <T,>() => request<T>({ type: 'map' }, undefined, o => o.type === 'map' ? (o.map as T) : undefined);
