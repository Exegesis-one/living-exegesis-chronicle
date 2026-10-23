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
/** Opening discoveries enclose a broad triangle; later discoveries extend the survey. */
export function nearbyPosition(places: Pick<AtlasSite, 'x' | 'y'>[], name: string) {
  const previous = places.at(-1);
  if (!previous) return { x: 50, y: 50 };
  if (places.length === 1) return { x: previous.x + 60, y: previous.y };
  if (places.length === 2) {
    const first = places[0];
    if (!first) return { x: previous.x, y: previous.y + 52 };
    const dx = previous.x-first.x, dy = previous.y-first.y, length = Math.hypot(dx,dy);
    const ux = length > 0 ? dx/length : 1, uy = length > 0 ? dy/length : 0;
    const altitude = Math.max(60,length)*Math.sqrt(3)/2;
    return { x: (first.x+previous.x)/2-uy*altitude, y: (first.y+previous.y)/2+ux*altitude };
  }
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

export interface InfillSite extends AtlasSite { name: string; terrain: Terrain; anchors: string[]; rule: string }
type Point = { x: number; y: number };
const cross = (a: Point, b: Point, c: Point) => (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
/** Convex survey border; collinear discoveries do not enclose land. */
export function surveyBorder(places: AtlasSite[]): AtlasSite[] {
  const sorted = [...places].sort((a,b) => a.x-b.x || a.y-b.y);
  if (sorted.length < 3) return [];
  const half = (points: AtlasSite[]) => {
    const result: AtlasSite[] = [];
    for (const point of points) {
      while (result.length >= 2) {
        const a = result.at(-2), b = result.at(-1);
        if (!a || !b || cross(a,b,point) > 0) break;
        result.pop();
      }
      result.push(point);
    }
    return result.slice(0,-1);
  };
  const hull = [...half(sorted), ...half([...sorted].reverse())];
  return hull.length >= 3 ? hull : [];
}
export function withinSurvey(point: Point, border: Point[]) {
  return border.length >= 3 && border.every((a,i) => { const b = border[(i+1)%border.length]; return b ? cross(a,b,point) >= -1e-8 : false; });
}
/** Small offline cartographic analogues, not imported or claimed real-world map observations. */
export function nextInfill(places: AtlasSite[], existing: InfillSite[]): InfillSite | null {
  const border = surveyBorder(places);
  if (border.length < 3) return null;
  const centre = { x: border.reduce((n,p) => n+p.x,0)/border.length, y: border.reduce((n,p) => n+p.y,0)/border.length };
  const seed = hash(places.map(p => p.id).join('|') + existing.length);
  for (let i = 0; i < 80; i++) {
    const a = border[(seed+i)%border.length], b = border[(seed+i+1)%border.length];
    if (!a || !b) continue;
    const u = Math.sqrt(((hash(`${seed}:${i}:u`)%900)+50)/1000), v = ((hash(`${seed}:${i}:v`)%900)+50)/1000;
    const point = { x: centre.x*(1-u)+((1-v)*a.x+v*b.x)*u, y: centre.y*(1-u)+((1-v)*a.y+v*b.y)*u };
    if (!withinSurvey(point,border) || [...places,...existing].some(p => Math.hypot(p.x-point.x,p.y-point.y)<4)) continue;
    const nearest = [...places].sort((a,b) => Math.hypot(a.x-point.x,a.y-point.y)-Math.hypot(b.x-point.x,b.y-point.y)).slice(0,3);
    const cues = nearest.flatMap(p => landscapeFeatures(p.description,p.terrain));
    const rule = cues.includes('coast') || cues.includes('island') ? 'coastal deposition' : cues.some(f => ['river','lake','marsh'].includes(f)) ? 'drainage hollow' : cues.includes('hill') ? 'slope erosion' : cues.includes('forest') ? 'woodland succession' : 'low-ground accumulation';
    const options: Record<string, [string, Terrain, string][]> = {
      'coastal deposition': [['Shingle bar','coast','A small shingle bar shelters a shallow tidal pool.'],['Reed inlet','marsh','Reeds occupy a sheltered inlet behind the shore.']],
      'drainage hollow': [['Overflow brook','river','A narrow stream drains the lower ground into a gravel basin.'],['Silt hollow','marsh','Fine silt gathers in a wet hollow fringed by reeds.']],
      'slope erosion': [['Scree apron','mountain','Loose stone forms a low scree apron beneath the hillside.'],['Seasonal gully','river','A shallow stream follows an erosion gully between the slopes.']],
      'woodland succession': [['Young grove','forest','Young trees fill a sheltered gap between older woods.'],['Root hollow','forest','Exposed roots surround a small hollow beneath the trees.']],
      'low-ground accumulation': [['Grassy hollow','plain','Long grass fills a shallow hollow in the open ground.'],['Gravel rise','plain','A low gravel rise interrupts the surrounding grassland.']],
    };
    const option = options[rule]?.[(seed+i)%2];
    if (!option) return null;
    return { id: `infill-${existing.length}`, ...point, name: option[0], terrain: option[1], description: option[2], anchors: nearest.map(p => p.id), rule };
  }
  return null;
}