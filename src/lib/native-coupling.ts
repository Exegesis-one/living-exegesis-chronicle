// How strongly, and in which direction, one part of a world acts on another: read off the world's own descent, not set. Each world's lineage came out of its IAS with its own memory, warmth and flexibility (lineageGenome), and the same loop plays out differently in each:
//  - A place that leans toward grudge and taking (native-basins.ts) CLOSES UP in a world whose people are stiff (low flexibility) and hungry (high harvest): it grows watchful, scapegoats and puts people out more. In a world of supple people it LOOSENS: taking is mended and the place grows lax about it.
//  - A place that leans toward telling and song HOLDS ITS SPEECH in a world whose inheritance channel copies faithfully: its idioms pass down unchanged. Where copying is poor, tellings leave no mark and the place drifts as fast as any other.
// The gains are per world; the pulls are per place and counted from the record. Off, nothing feeds back (the pulls stay descriptive).
import type { NativeCivilization } from './native-civilization';
import { lineageGenome, copyError } from './native-temperament';
import { basinsOf } from './native-basins';
import { hash } from './library';

export const COUPLING = { on: false };
export interface Gains { close: number; hold: number }
const gcache = new WeakMap<object, Gains>();
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
/** This world's coupling gains: close (+ tightens, - loosens, range about -1.5..1.5) and hold (0..2). */
export function gainsOf(w: NativeCivilization): Gains {
  let g = gcache.get(w.descent); if (g) return g;
  const L = lineageGenome(w), at = (n: string) => L[['harvest', 'ingestion', 'mobility', 'branching', 'cohesion', 'sensing', 'memory', 'manipulation', 'flexibility', 'size'].indexOf(n)] ?? 0.5, s = w.descent.seed;
  // Only some loci vary between lineages (selection pushes memory, cohesion, mobility, sensing and manipulation to the ceiling in every one): flexibility and appetite do, and so does how faithfully the inheritance channel copies.
  const flex = at('flexibility'), harvest = at('harvest'), fidelity = Math.max(0, Math.min(1, 1 - copyError(w) / 0.06));
  g = { close: 2.4 * (0.7 - flex) * (0.6 + 0.8 * harvest) * (0.8 + 0.4 * u(s, 'cg')), hold: 2 * fidelity * (0.7 + 0.6 * u(s, 'hg')) };
  gcache.set(w.descent, g); return g;
}
const pcache = new WeakMap<object, { key: string; v: ReturnType<typeof basinsOf> }>();
function pulls(w: NativeCivilization) { const key = `${w.ticks}:${w.people.length}:${w.episodes.length}`, c = pcache.get(w); if (c && c.key === key) return c.v; const v = basinsOf(w); pcache.set(w, { key, v }); return v; }
const lean = (w: NativeCivilization, siteId: string, k: 'taking' | 'telling') => Math.max(0, (pulls(w)[siteId]?.find(x => x.pull === k)?.ratio ?? 1) - 1);
/** How much tighter (positive) or looser (negative) a place is for its pull toward taking, 0..±0.4. */
export const tightenOf = (w: NativeCivilization, siteId: string) => !COUPLING.on ? 0 : Math.max(-0.4, Math.min(0.4, 0.25 * gainsOf(w).close * Math.min(2, lean(w, siteId, 'taking'))));
/** Share of a person's own turns of phrase that a place's telling holds fixed, 0..0.8. */
export const holdOf = (w: NativeCivilization, siteId: string) => !(COUPLING.on || (w as { systems?: boolean }).systems) ? 0 : Math.max(0, Math.min(0.8, 0.3 * gainsOf(w).hold * Math.min(2, lean(w, siteId, 'telling'))));
