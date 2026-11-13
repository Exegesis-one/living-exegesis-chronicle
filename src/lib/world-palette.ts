// Colour for the forming world. The page is paper and ink; the living world adds hue that comes from
// the world itself: ground tints from the IAS mineral precipitation, water from the fluid medium,
// each lineage's colour from its own traits and genome. Purely visual (engine posits, not evidence).
import type { PlanetaryAffordanceVector } from './planetary-affordance';
import type { EcologicalNode } from './descent-types';

export interface WorldPalette { ground: [string, string, string, string]; water: string; mineral: string; mineralDark: string; erosion: number }
const ok = (l: number, c: number, h: number, a = 1) => `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${Math.round(h) % 360}${a < 1 ? ` / ${a}` : ''})`;

export function paletteOf(pav?: PlanetaryAffordanceVector): WorldPalette {
  const min = pav?.mineralPrecipitation ?? 'carbon-neutral', med = pav?.fluidMedium ?? 'aqueous-rapid', diss = pav?.dissipationRate ?? 'mineralizing-preservation';
  const hue = { 'carbon-neutral': 135, 'silica-heavy': 55, 'ferrous-alkaline': 32, 'evaporite-brine': 195 }[min] ?? 135;
  const chroma = { 'carbon-neutral': 0.04, 'silica-heavy': 0.05, 'ferrous-alkaline': 0.09, 'evaporite-brine': 0.035 }[min] ?? 0.04;
  const water = { 'aqueous-rapid': ok(0.62, 0.09, 235), 'viscous-hydrocarbon': ok(0.34, 0.06, 65), 'ammoniacal': ok(0.7, 0.08, 150), 'vapor-sparse': ok(0.82, 0.03, 285) }[med] ?? ok(0.62, 0.09, 235);
  return { ground: [water, ok(0.8, chroma, hue), ok(0.7, chroma * 1.3, hue - 8), ok(0.55, chroma * 1.5, hue - 18)], water,
    mineral: ok(0.78, chroma * 2.2, hue + 40), mineralDark: ok(0.45, chroma * 1.6, hue + 20),
    erosion: { 'rapid-weathering': 1, 'mineralizing-preservation': 0.45, 'glass-static': 0.15 }[diss] ?? 0.45 };
}
/** A lineage's colour from its niche, traits and genome: makers green to teal (a captured maker module turns it teal), eaters across warm-to-violet by how they move and sense. */
export function lineageColor(n: EcologicalNode): { stroke: string; fill: string; hue: number } {
  const t = n.traits, captured = n.genome?.some(g => g.origin.startsWith('capture')) ?? false;
  const hue = n.niche === 'harvester' ? (captured ? 178 : 100 + 70 * t.branching + 40 * t.cohesion)
    : n.niche === 'ingestor' ? (12 + 150 * t.mobility + 120 * t.sensing + 60 * t.manipulation) % 360
    : n.niche === 'recycler' ? 62 + 30 * t.size : n.niche === 'virus' ? 320 : 210 + 40 * t.flexibility;
  const l = n.niche === 'harvester' ? 0.5 - t.size * 0.1 : n.niche === 'ingestor' ? 0.52 : n.niche === 'recycler' ? 0.4 : 0.55;
  const c = n.niche === 'recycler' ? 0.07 : n.niche === 'microbe' ? 0.06 : 0.14;
  return { stroke: ok(l, c, hue), fill: ok(l + 0.2, c * 0.8, hue, 0.55), hue };
}
