// Physical ground of the survey: elevation, water flow, wind, humidity and weather.
// All pure functions of site coordinates/terrains and the world clock, so nothing is saved
// and old books gain rivers and weather without migration.
import { hash } from './library';
import { CALENDAR, temperatureAt, quarterOf } from './calendar';

export interface Ground { x: number; y: number; terrain?: string | undefined }
export interface Point { x: number; y: number }

/** Anchor heights by terrain (0 sea level → 1 summit). */
export const TERRAIN_HEIGHT: Record<string, number> = {
  mountain: 0.85, hill: 0.6, forest: 0.4, plain: 0.36, ruin: 0.4, river: 0.16, lake: 0.12, marsh: 0.04, coast: 0.02,
};
const WET = new Set(['river', 'lake', 'marsh', 'coast']);
const heightOf = (t?: string) => TERRAIN_HEIGHT[t ?? 'plain'] ?? 0.36;

/** Smooth seeded ridge noise in [-1, 1]. */
function ridge(x: number, y: number, seed: number) {
  const a = (seed % 997) / 997 * Math.PI * 2;
  return 0.5 * Math.sin(x * 0.11 + a) * Math.cos(y * 0.09 - a) + 0.5 * Math.sin((x + y) * 0.05 + a * 2);
}

/** Continuous elevation field H(x, y): inverse-distance weighted terrain anchors plus ridges. */
export function elevation(p: Point, sites: Ground[], seed = 0): number {
  if (!sites.length) return 0.36;
  let num = 0, den = 0;
  for (const s of sites) {
    const d2 = (s.x - p.x) ** 2 + (s.y - p.y) ** 2 + 1;
    const w = 1 / (d2 * Math.sqrt(d2));
    num += w * heightOf(s.terrain); den += w;
  }
  return Math.max(0, Math.min(1, num / den + 0.04 * ridge(p.x, p.y, seed)));
}

/** Humidity H₂O(x,y) in [0,1]: proximity to wet ground, lowered by height. */
export function humidity(p: Point, sites: Ground[], seed = 0): number {
  const wet = sites.filter(s => WET.has(s.terrain ?? ''));
  const near = wet.length ? Math.min(...wet.map(s => Math.hypot(s.x - p.x, s.y - p.y))) : 60;
  return Math.max(0, Math.min(1, 0.9 * Math.exp(-near / 25) + 0.3 - 0.35 * elevation(p, sites, seed)));
}

/** Streams: springs on high ground descend the elevation gradient until they reach wet ground or a basin. */
const streamCache = new Map<string, Point[][]>();
export function streams(sites: Ground[], seed = 0, border?: Point[]): Point[][] {
  const key = `${seed}|${sites.map(s => `${s.terrain}:${s.x.toFixed(1)},${s.y.toFixed(1)}`).join(';')}`;
  const hit = streamCache.get(key); if (hit) return hit;
  if (streamCache.size > 6) streamCache.clear();
  const out = traceStreams(sites, seed, border);
  streamCache.set(key, out);
  return out;
}
function traceStreams(sites: Ground[], seed: number, border?: Point[]): Point[][] {
  const springs = sites.filter(s => s.terrain === 'mountain' || s.terrain === 'hill');
  const sinks = sites.filter(s => WET.has(s.terrain ?? ''));
  const inside = (p: Point) => !border || border.length < 3 || within(p, border);
  return springs.map(spring => {
    const line: Point[] = [{ x: spring.x, y: spring.y + 3 }];
    for (let i = 0; i < 60; i++) {
      const cur = line[line.length - 1]!;
      if (sinks.some(s => Math.hypot(s.x - cur.x, s.y - cur.y) < 3)) break;
      const sinkHere = nearest(cur, sinks), here = elevation(cur, sites, seed) + (sinkHere ? Math.hypot(sinkHere.x - cur.x, sinkHere.y - cur.y) * 0.0015 : 0);
      let best: Point | null = null, bestH = here;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2, q = { x: cur.x + Math.cos(a) * 1.6, y: cur.y + Math.sin(a) * 1.6 };
        // Pull gently towards the nearest sink so water finds the sea across flat plains.
        const sink = nearest(q, sinks), pull = sink ? Math.hypot(sink.x - q.x, sink.y - q.y) * 0.0015 : 0;
        const h = elevation(q, sites, seed) + pull;
        if (h < bestH && inside(q)) { bestH = h; best = q; }
      }
      if (!best) break;
      line.push(best);
    }
    return line;
  }).filter(l => l.length > 3);
}

function nearest(p: Point, list: Point[]) {
  let best: Point | undefined, d = Infinity;
  for (const s of list) { const e = Math.hypot(s.x - p.x, s.y - p.y); if (e < d) { d = e; best = s; } }
  return best;
}
function within(p: Point, poly: Point[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!, b = poly[j]!;
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** Downstream neighbour of a site along the water network, or undefined if it is itself a sink. */
export function downstream<T extends Ground>(site: T, sites: T[], seed = 0): T | undefined {
  const h = elevation(site, sites, seed);
  return sites.filter(s => s !== site && elevation(s, sites, seed) < h - 0.02)
    .sort((a, b) => Math.hypot(a.x - site.x, a.y - site.y) - Math.hypot(b.x - site.x, b.y - site.y))[0];
}

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];
export type Sky = 'fair' | 'mist' | 'drizzle' | 'rain' | 'gale' | 'frost' | 'snow';
export interface Weather { season: Season; windDeg: number; windName: string; strength: number; sky: Sky; temperature: number; line: string }

const COMPASS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
export const SEASON_TICKS = 240;

/** Weather at a world tick: seasons cycle, wind veers in seeded spells, sky follows humidity and cold. */
export function weatherAt(ticks: number, seed = 0, wetness = 0.5): Weather {
  const season = SEASONS[CALENDAR.on ? quarterOf(ticks, seed) : Math.floor(ticks / SEASON_TICKS) % 4]!;
  const spell = Math.floor(ticks / 40), r = hash(`${seed}:wx:${spell}`);
  const prevailing = (seed % 360);
  const windDeg = (prevailing + ((r % 120) - 60) + 360) % 360;
  const strength = ((r >>> 8) % 100) / 100;
  const temperature = (CALENDAR.on ? temperatureAt(ticks, seed) : { spring: 0.5, summer: 0.8, autumn: 0.45, winter: 0.15 }[season]) + (((r >>> 16) % 20) - 10) / 100;
  const rain = wetness * 0.6 + ((r >>> 4) % 100) / 250;
  const sky: Sky = temperature < 0.2 ? (rain > 0.5 ? 'snow' : 'frost') : strength > 0.85 ? 'gale' : rain > 0.62 ? 'rain' : rain > 0.5 ? 'drizzle' : rain > 0.4 && temperature < 0.55 ? 'mist' : 'fair';
  const windName = COMPASS[Math.round(windDeg / 45) % 8]!;
  const words: Record<Sky, string> = { fair: 'fair skies', mist: 'mist in the low ground', drizzle: 'a thin drizzle', rain: 'steady rain', gale: 'a hard gale', frost: 'frost on the ground', snow: 'snow falling' };
  return { season, windDeg, windName, strength, sky, temperature, line: `${season[0]!.toUpperCase()}${season.slice(1)} · ${words[sky]} · wind from the ${COMPASS[(Math.round(windDeg / 45) + 4) % 8]}` };
}

/** Unit vector the wind blows towards. */
export const windVector = (w: Weather) => ({ x: Math.cos(w.windDeg * Math.PI / 180), y: Math.sin(w.windDeg * Math.PI / 180) });
