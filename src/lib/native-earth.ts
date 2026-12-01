// Real ground under the generated world (default off). One elevation grid for a small piece of the Earth replaces the invented relief:
// the map's tile heights and the sites' elevation in the ecology read it. Rivers, wetness, soil, cover and rock are still derived from
// that height by the existing code; the life and the people are still generated. With EARTH.on false, or no grid loaded, nothing changes.
export interface EarthGrid { name: string; w: number; h: number; /** metres above sea level, row-major, north row first */ metres: Float32Array; lo: number; hi: number; /** bbox in degrees */ bbox?: [number, number, number, number] }
/** `riverAt`: share of the map's tiles whose water must pass a tile for it to run as a river (catchment alone, on real ground). */
export const EARTH: { on: boolean; grid?: EarthGrid; riverAt: number; /** the same on a finer map (about the catchment of a real stream there) */ fineRiverAt: number; /** the section's climate on the engine's 0..1 axes (posits): mean warmth, cooling with height, rain, and wetness of the air/ground (aridity 1 = never dry) */ climate: { temp: number; lapse: number; rain: number; aridity: number; alt: number } } = { on: false, riverAt: 0.004, fineRiverAt: 0.0008, climate: { temp: 0.46, lapse: 0.06, rain: 0.6, aridity: 0.95, alt: 0.45 } };

/** Build a grid from plain data (the shape scripts/earth-convert.py writes). */
export function earthFrom(j: { name: string; w: number; h: number; metres: number[]; bbox?: [number, number, number, number] }): EarthGrid {
  const metres = Float32Array.from(j.metres); let lo = Infinity, hi = -Infinity; for (const v of metres) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return { name: j.name, w: j.w, h: j.h, metres, lo, hi, ...(j.bbox ? { bbox: j.bbox } : {}) };
}
export const earthActive = () => EARTH.on && !!EARTH.grid;

/** Elevation in metres at (u,v) in 0..1 across the section (bilinear). */
export function earthMetres(u: number, v: number): number {
  const g = EARTH.grid!, fx = Math.max(0, Math.min(1, u)) * (g.w - 1), fy = Math.max(0, Math.min(1, v)) * (g.h - 1), x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(g.w - 1, x0 + 1), y1 = Math.min(g.h - 1, y0 + 1), tx = fx - x0, ty = fy - y0, m = g.metres;
  return m[y0 * g.w + x0]! * (1 - tx) * (1 - ty) + m[y0 * g.w + x1]! * tx * (1 - ty) + m[y1 * g.w + x0]! * (1 - tx) * ty + m[y1 * g.w + x1]! * tx * ty;
}
/** The same, scaled to 0..1 between the section's lowest and highest ground. */
export const earthUnit = (u: number, v: number) => { const g = EARTH.grid!; return (earthMetres(u, v) - g.lo) / Math.max(1e-6, g.hi - g.lo); };

const loading = new Map<string, Promise<EarthGrid | null>>();
/** Call wherever a world is opened: a world that stands on a real section loads that section's grid and turns it on; any other world turns it off. Needed in every thread that computes the map or runs the ecology. */
export async function ensureEarth(w: { earth?: string } | null | undefined): Promise<void> {
  if (!w?.earth) { EARTH.on = false; return; }
  if (EARTH.grid?.name.toLowerCase() !== w.earth) {
    const name = w.earth; const p = loading.get(name) ?? fetch(`/earth/${name}.json`).then(r => r.ok ? r.json() : null).then(j => j ? earthFrom(j) : null).catch(() => null); loading.set(name, p);
    const g = await p; if (g) EARTH.grid = g;
  }
  EARTH.on = !!EARTH.grid;
}
