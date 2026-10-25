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

export interface InfillSite extends AtlasSite { name: string; terrain: Terrain; anchors: string[]; rule: string; fauna?: string; flora?: string[]; stage?: number; tended?: boolean }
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
type Analogue = [string, Terrain, string];
/** Offline cartographic analogues grouped by the process that usually forms them. */
export const INFILL_ANALOGUES: Record<string, Analogue[]> = {
  'coastal deposition': [['Shingle bar','coast','A small shingle bar shelters a shallow tidal pool.'],['Reed inlet','marsh','Reeds occupy a sheltered inlet behind the shore.'],['Dune slack','marsh','A damp hollow lies between low dunes, rushes rooted in the sand.'],['Salt meadow','plain','Short salt-grass spreads over flats the tide reaches twice a month.'],['Tidal creek','river','A winding creek fills and drains with every tide.'],['Sea-thorn scrub','forest','Wind-cut thorn bushes lean inland above the strand.']],
  'drainage hollow': [['Overflow brook','river','A narrow stream drains the lower ground into a gravel basin.'],['Silt hollow','marsh','Fine silt gathers in a wet hollow fringed by reeds.'],['Willow run','river','Pollarded willows line a slow stream between soft banks.'],['Oxbow pool','lake','A cut-off loop of old channel holds still, dark water.'],['Alder carr','forest','Alders stand knee-deep in a waterlogged thicket.'],['Peat moss','marsh','Spongy peat holds pools of brown water among the sedge.'],['Springhead','lake','Clear water rises from a mossy spring and spills away.']],
  'slope erosion': [['Scree apron','mountain','Loose stone forms a low scree apron beneath the hillside.'],['Seasonal gully','river','A shallow stream follows an erosion gully between the slopes.'],['Gorse bank','plain','Gorse in yellow flower covers a steep, stony bank.'],['Slate outcrop','mountain','Grey slate breaks through the turf in tilted ledges.'],['Hanging copse','forest','Stunted oaks cling to a slope too steep to graze.'],['Hollow way','ruin','An old track has worn itself deep between banked hedges.']],
  'woodland succession': [['Young grove','forest','Young trees fill a sheltered gap between older woods.'],['Root hollow','forest','Exposed roots surround a small hollow beneath the trees.'],['Hazel coppice','forest','Hazel stools send up straight poles in a cut-over clearing.'],['Bramble brake','plain','A dense brake of bramble and briar closes an old clearing.'],['Windthrow glade','plain','Fallen trunks lie where a gale opened the canopy to light.'],['Birch copse','forest','Pale birches crowd a well-drained knoll.'],['Woodland pool','lake','A leaf-dark pool lies in a hollow under the trees.']],
  'low-ground accumulation': [['Grassy hollow','plain','Long grass fills a shallow hollow in the open ground.'],['Gravel rise','plain','A low gravel rise interrupts the surrounding grassland.'],['Meadow brook','river','A clear brook meanders through flowering meadow.'],['Rush fen','marsh','Rushes and standing water fill a level fen.'],['Thorn hedge','forest','An old line of hawthorn crosses the open ground.'],['Lone oak','forest','A single broad oak stands over the pasture.'],['Field cairn','ruin','Stones cleared from the turf are heaped into a cairn.'],['Dew pond','lake','A shallow round pond collects rain on the open ground.']],
};
/** Wildlife each terrain plausibly supports; animals add life without altering the landform. */
export const FAUNA: Record<Terrain, string[]> = {
  coast: ['seals hauled out on the rocks', 'oystercatchers along the tideline', 'gulls nesting on the ledges', 'a heron fishing the shallows'],
  marsh: ['a bittern booming in the reeds', 'frogs in every pool', 'snipe rising from the sedge', 'dragonflies over the open water'],
  river: ['an otter slide on the bank', 'trout in the shaded runs', 'a kingfisher on a low branch', 'water voles among the roots'],
  lake: ['moorhens nesting at the margin', 'swallows skimming the water', 'pike lying under the lilies', 'deer coming down to drink'],
  forest: ['roe deer browsing the understory', 'a badger sett among the roots', 'wild bees in a hollow trunk', 'owls calling at dusk', 'red squirrels in the canopy'],
  plain: ['hares in the long grass', 'a kestrel hovering overhead', 'larks singing high above', 'wild ponies grazing', 'partridges in the stubble'],
  mountain: ['ravens on the crags', 'wild goats on the ledges', 'an adder basking on warm stone', 'a buzzard circling the slope'],
  cave: ['bats roosting in the dark', 'a fox earth at the entrance'],
  island: ['puffins in the turf burrows', 'seals in the sheltered cove'],
  ruin: ['jackdaws in the broken stones', 'lizards on the warm walls', 'a barn owl in the old masonry'],
  tower: ['swifts under the eaves'], shrine: ['doves at the threshold'],
};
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
    // Real ground is a mosaic: the dominant process supplies most features, the open ground the rest.
    const pool = [...(INFILL_ANALOGUES[rule] ?? []), ...(rule === 'low-ground accumulation' ? INFILL_ANALOGUES['drainage hollow']!.slice(0, 4) : INFILL_ANALOGUES['low-ground accumulation']!.slice(2, 6))];
    // Avoid repeating the name of the closest existing features so neighbouring ground differs.
    const nearby = new Set(existing.filter(p => Math.hypot(p.x-point.x,p.y-point.y) < 14).map(p => p.name));
    const start = hash(`${seed}:${i}:pick`) % pool.length;
    const option = Array.from({ length: pool.length }, (_, k) => pool[(start + k) % pool.length]).find(o => o && !nearby.has(o[0])) ?? pool[start];
    if (!option) return null;
    const animals = FAUNA[option[1]] ?? [];
    const fauna = hash(`${seed}:${i}:fauna`) % 3 === 2 ? undefined : animals[hash(`${seed}:${i}:beast`) % animals.length];
    return { id: `infill-${existing.length}`, ...point, name: option[0], terrain: option[1], description: option[2], anchors: nearest.map(p => p.id), rule, ...(fauna ? { fauna } : {}) };
  }
  return null;
}
/** A point beyond the current survey edge, so a pioneer's new land enlarges the border outward. */
export function frontierPosition(places: Pick<AtlasSite, 'x' | 'y'>[], seed: number) {
  const border = surveyBorder(places as AtlasSite[]);
  if (border.length < 3) return null;
  const centre = { x: border.reduce((n,p) => n+p.x,0)/border.length, y: border.reduce((n,p) => n+p.y,0)/border.length };
  const a = border[seed % border.length], b = border[(seed + 1) % border.length];
  if (!a || !b) return null;
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const dx = mid.x - centre.x, dy = mid.y - centre.y, len = Math.hypot(dx, dy) || 1;
  const reach = 30 + seed % 15;
  return { x: mid.x + dx / len * reach, y: mid.y + dy / len * reach };
}
/** Roads: a minimum spanning tree over settlements and discoveries, so every place is reachable and none moves. */
export function atlasRoads<T extends Point & { id: string }>(nodes: T[]): [T, T][] {
  if (nodes.length < 2) return [];
  const inTree = [nodes[0]!], rest = nodes.slice(1), edges: [T, T][] = [];
  while (rest.length) {
    let best: [number, number, number] = [Infinity, 0, 0];
    inTree.forEach((a, i) => rest.forEach((b, j) => { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < best[0]) best = [d, i, j]; }));
    const [, i, j] = best; const b = rest.splice(j, 1)[0]!;
    edges.push([inTree[i]!, b]); inTree.push(b);
  }
  return edges;
}

export type Cover = 'woods' | 'fields' | 'reeds' | 'contours' | 'scrub';
/** Ground cover filling every empty cell inside the survey, following the nearest known terrain. Derived, never saved. */
export function groundCover(border: Point[], occupied: Point[], terrains: (Point & { terrain?: string })[], step = 4): (Point & { cover: Cover; seed: number })[] {
  if (border.length < 3) return [];
  const xs = border.map(p => p.x), ys = border.map(p => p.y), out: (Point & { cover: Cover; seed: number })[] = [];
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += step) for (let y = Math.min(...ys); y <= Math.max(...ys); y += step) {
    const seed = (Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(y * 10), 19349663)) >>> 0;
    const p = { x: x + (seed % 100) / 100 * step * 0.6, y: y + ((seed >>> 8) % 100) / 100 * step * 0.6 };
    if (!withinSurvey(p, border) || occupied.some(o => Math.hypot(o.x - p.x, o.y - p.y) < 3)) continue;
    const near = [...terrains].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]?.terrain ?? 'plain';
    const t = String(near);
    const cover: Cover = /forest|wood/.test(t) ? (seed % 4 ? 'woods' : 'scrub') : /coast|marsh|lake|river/.test(t) ? (seed % 3 ? 'reeds' : 'fields')
      : /hill|mountain|ridge/.test(t) ? (seed % 3 ? 'contours' : 'woods') : seed % 3 === 0 ? 'woods' : seed % 3 === 1 ? 'fields' : 'scrub';
    out.push({ ...p, cover, seed });
  }
  return out;
}
