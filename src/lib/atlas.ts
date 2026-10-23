import { hash } from './library';
import type { Terrain } from './naming';

export const LANDSCAPE_CUES = {
  hill: /\b(hills?\w*|ridge\w*|mountain\w*|cliffs?|peaks?|crags?)\b/i,
  terraces: /\b(terrace\w*|stepped|steps|stair\w*)\b/i,
  coast: /\b(coast\w*|shore\w*|sea|ocean|waves?|tide\w*|beach\w*|harbou?r\w*)\b/i,
  lake: /\b(lakes?|pools?|mere|well)\b/i,
  river: /\b(rivers?|streams?|brooks?|channels?)\b/i,
  forest: /\b(forest\w*|wooded|woods?|trees?|pines?|groves?|birch|oak)\b/i,
  marsh: /\b(marsh\w*|bog\w*|fen\w*|swamp\w*|reeds?|peat)\b/i,
  ruins: /\b(ruins?|foundations?|abandoned|masonry|enclosures?|broken walls?)\b/i,
  building: /\b(house\w*|hall|mill|workshop|storehouse|watchhouse|tower|castle|temple|shrine|church|courtyard)\b/i,
  cave: /\b(caves?|caverns?|grotto|tunnels?)\b/i,
  island: /\b(islands?|isles?)\b/i,
};
export type LandscapeFeature = keyof typeof LANDSCAPE_CUES;
const FALLBACK: Record<Terrain, LandscapeFeature[]> = {
  mountain: ['hill'], forest: ['forest'], coast: ['coast'], lake: ['lake'], marsh: ['marsh'], river: ['river'],
  plain: [], cave: ['cave'], island: ['island', 'coast'], ruin: ['ruins'], tower: ['building'], shrine: ['building'],
};
/** Only the inscribed interpretation is reality; naming etymology is not geographical evidence. */
export function landscapeFeatures(description: string, terrain: Terrain = 'plain'): LandscapeFeature[] {
  const prose = description.split(/\n\s*Name:/i)[0] ?? '';
  const found = (Object.keys(LANDSCAPE_CUES) as LandscapeFeature[]).filter(k => LANDSCAPE_CUES[k].test(prose));
  if (found.includes('terraces') && !found.includes('hill')) found.unshift('hill');
  return found.length ? found : [...FALLBACK[terrain]];
}
export interface AtlasSite { id: string; x: number; y: number; description: string; terrain?: Terrain; adjoining?: string | undefined }
/** An expanding survey, with no fixed boundary that would pile discoveries along an edge. */
export function nearbyPosition(places: Pick<AtlasSite, 'x' | 'y'>[], name: string) {
  const previous = places.at(-1);
  if (!previous) return { x: 50, y: 50 };
  const start = (hash(name) % 360) * Math.PI / 180;
  let best = { x: previous.x + 26, y: previous.y }, clearance = -1;
  for (let i = 0; i < 32; i++) {
    const angle = start + i * Math.PI * (3 - Math.sqrt(5));
    const distance = 24 + i % 5;
    const point = { x: previous.x + Math.cos(angle) * distance, y: previous.y + Math.sin(angle) * distance };
    const nearest = Math.min(...places.map(p => Math.hypot(point.x - p.x, point.y - p.y)));
    if (nearest > clearance) { best = point; clearance = nearest; }
    if (nearest >= 23) return point;
  }
  return best;
}
export type TerrainBridge = 'shoreline' | 'stream' | 'ridge' | 'tree-line' | 'contour';
export function terrainBridge(a: AtlasSite, b: AtlasSite): TerrainBridge {
  const features = [...landscapeFeatures(a.description, a.terrain), ...landscapeFeatures(b.description, b.terrain)];
  if (features.includes('coast') || features.includes('island')) return 'shoreline';
  if (features.some(f => f === 'river' || f === 'lake' || f === 'marsh')) return 'stream';
  if (features.includes('hill')) return 'ridge';
  if (features.includes('forest')) return 'tree-line';
  return 'contour';
}
export function atlasConnections<T extends AtlasSite>(places: T[]) {
  return places.flatMap((place, i) => {
    const previous = place.adjoining ? places.find(p => p.id === place.adjoining) : places[i - 1];
    return previous ? [{ from: previous, to: place, terrain: terrainBridge(previous, place) }] : [];
  });
}