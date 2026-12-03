// Saved and baked worlds carry a `format`. Whatever reads one runs it through here first, so a later engine change can bring an old world forward in small, named steps instead of breaking it.
// Add a change by raising FORMAT and adding STEPS[old] that returns the world in the next shape; never edit an old step. A world that fails a step or the shape check is refused (null) and the caller falls back to a baked or new world.
import { unpackWorld } from './world-pack';
export const FORMAT = 4;
/** The shape of a baked file: packed (sparse flora, genomes as differences). A packed file is stamped with this and brought to FORMAT by the step below when it is read. */
export const PACKED = 2;
type Raw = Record<string, unknown> & { format?: number };
/** Each step takes a world of format n and returns one of format n + 1. Format 1 is every world made before formats were kept. */
const STEPS: Record<number, (w: Raw) => Raw> = {
  1: w => unpackWorld(w as { flora?: unknown }) as Raw, // 1 -> 2: flora tile maps may be stored sparse
  2: w => unpackWorld(w as { flora?: unknown }) as Raw, // 2 -> 3: packed files (sparse flora, genomes as differences) are opened; a world that was not packed is left as it is
  3: w => {
    w['people'] = (w['people'] as Record<string, unknown>[]).map(person => {
      const next = { ...person };
      if (typeof next['seen'] === 'number') {
        next['deathExposure'] ??= next['seen'];
        delete next['seen'];
      }
      if (typeof next['regard'] === 'number') {
        next['esteem'] ??= next['regard'];
        delete next['regard'];
      }
      return next;
    });
    return w;
  }, // 3 -> 4: separate scalar esteem/death exposure from social regard and the film snapshot
};
const sound = (w: unknown): w is Raw => { const x = w as Raw | null; return !!x && typeof x === 'object' && !!x['descent'] && Array.isArray(x['people']) && Array.isArray(x['sites']) && Array.isArray(x['records']) && typeof x['ticks'] === 'number'; };
export function migrateWorld<T>(world: unknown): T | null {
  try {
    if (!sound(world)) return null; let w: Raw = world, f = typeof w.format === 'number' ? w.format : 1;
    while (f < FORMAT) { const step = STEPS[f]; if (!step) return null; w = step(w); f++; w.format = f; }
    return w as unknown as T; // a world of a newer format than this code is handed back as it is
  } catch { return null; }
}
/** The world as it should be written: stamped with the current format. */
export const stamp = <T extends object>(w: T): T => ({ ...w, format: FORMAT });

/** A packed baked world as it should be written: stamped so that reading it opens it. */
export const stampPacked = <T extends object>(w: T): T => ({ ...w, format: PACKED });
