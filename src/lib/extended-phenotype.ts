/**
 * Extended phenotype: houses, plants, animals and people at a settlement grown from ONE loop --
 * Fibonacci seeds -> Voronoi tiles -> footpath flux -> threshold. A shelter is a calcified tile
 * cluster around low-flux ground beside the paths; a plant is a phyllotactic rosette on quiet tiles;
 * a body (animal or person) is a Voronoi foam packed inside its silhouette. Pure, derived, never saved.
 */
import { fibonacciSeeds, latticeSeeds, voronoi, centroid, areaOf, shrink, divergenceOf, type Pt } from './unified-substrate';
import { phyllotaxis } from './cellular-patterns';
import type { PlanetaryAffordanceVector } from './planetary-affordance';

export type Role = 'path' | 'shelter' | 'plant' | 'ground';
export interface PhenoTile { poly: Pt[]; c: Pt; flux: number; role: Role; height: number; anchor?: number }
export interface BodyCell { poly: Pt[]; part: 'head' | 'torso' | 'limb' | 'garment' }

const ring = (r: number, n = 16): Pt[] => Array.from({ length: n }, (_, i) => ({ x: Math.cos(i / n * Math.PI * 2) * r, y: Math.sin(i / n * Math.PI * 2) * r }));
const distSeg = (p: Pt, a: Pt, b: Pt) => { const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L)); return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };

/** Footpaths: every dwelling's door walks to the common centre; flux is how many paths a tile sits on. */
export function settlementTiles(salt: string, anchors: { x: number; y: number; h: number }[], pav: PlanetaryAffordanceVector | undefined, R = 4, n = 70, boundary?: Pt[]): PhenoTile[] {
  const { alpha, regime } = divergenceOf(pav), seeds = regime === 'crystal' || regime === 'fracture' ? latticeSeeds(R*1.3,R*.32,regime === 'crystal',salt) : fibonacciSeeds(n, R / Math.sqrt(n), alpha, salt, 0.5), polys = voronoi(seeds, boundary ?? ring(R, 20)), o = { x: 0, y: 0 }, w = R * 0.11;
  const cents = polys.map(centroid), core = new Map<number, number>();
  // The tile under each door is calcified first; that is the shelter's seed cell.
  anchors.forEach((a, i) => { let k = 0, d = Infinity; cents.forEach((c, j) => { const e = Math.hypot(c.x - a.x, c.y - a.y); if (e < d) { d = e; k = j; } }); core.set(k, i); });
  return polys.map((poly, idx) => { const c = centroid(poly), flux = anchors.reduce((s, a) => s + (distSeg(c, a, o) < w * 1.6 ? 1 : 0), 0) + (Math.hypot(c.x, c.y) < w * 2 ? 2 : 0);
    let best = -1, bd = Infinity; anchors.forEach((a, i) => { const d = Math.hypot(c.x - a.x, c.y - a.y); if (d < bd) { bd = d; best = i; } });
    best = core.get(idx) ?? best;
    const shelter = core.has(idx) || (flux === 0 && best >= 0 && bd < R * 0.17), quiet = flux === 0 && Math.hypot(c.x, c.y) > R * 0.55;
    const role: Role = shelter ? 'shelter' : flux > 0 ? 'path' : quiet && areaOf(poly) > 0 ? 'plant' : 'ground';
    return { poly, c, flux, role, height: shelter ? anchors[best]?.h ?? 0 : 0, ...(shelter ? { anchor: best } : {}) }; }).filter(t => t.poly.length > 2 && areaOf(t.poly) > 1e-8);
}

/** Plant on a quiet tile: Fibonacci leaves, count by tile area (more light-catching surface, more leaves). */
export const plantOf = (t: PhenoTile, scale: number) => phyllotaxis(Math.max(5, Math.min(21, Math.round(areaOf(t.poly) * 40))), scale * 0.05).map(p => ({ x: t.c.x + p.x, y: t.c.y + p.y }));

/** A body is a Voronoi foam inside its own silhouette; the same rule makes a grazer (long) or a person (upright). */
export function bodyFoam(salt: string, upright: boolean, stature = 1): BodyCell[] {
  const sil: Pt[] = upright ? [{ x: -0.18, y: 0 }, { x: 0.18, y: 0 }, { x: 0.2, y: -0.95 * stature }, { x: 0.1, y: -1.3 * stature }, { x: -0.1, y: -1.3 * stature }, { x: -0.2, y: -0.95 * stature }]
    : [{ x: -0.6, y: -0.15 }, { x: 0.45, y: -0.15 }, { x: 0.7, y: -0.5 }, { x: 0.45, y: -0.6 }, { x: -0.6, y: -0.55 }];
  const seeds = fibonacciSeeds(upright ? 13 : 11, 0.09, 2.39996323, salt, 0.3).map(p => upright ? { x: p.x * 0.8, y: -0.65 * stature + p.y * 2.2 * stature } : { x: p.x * 2.4, y: -0.37 + p.y * 0.9 });
  return voronoi(seeds, sil).filter(p => p.length > 2).map(poly => { const c = centroid(poly);
    const part: BodyCell['part'] = upright ? (c.y < -1.08 * stature ? 'head' : c.y > -0.4 * stature ? 'limb' : 'garment') : (c.x > 0.4 ? 'head' : 'torso');
    return { poly: shrink(poly, 0.9), part }; });
}
