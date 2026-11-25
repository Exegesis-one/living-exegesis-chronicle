// Plants as living ground cover on the map: where each kind can grow is set by the ground and the weather it meets, and it
// spreads, fruits and seeds like a plant.
//  - SOIL has a chemistry per tile (acidity, fertility, salt), read from what the tile is made of (its rock and strata, how
//    wet it is, whether it lies low where silt settles) and from the world's own mineral regime (the affordance vector's
//    precipitation: carbon-neutral, silica-heavy, ferrous-alkaline or evaporite brine). Plants add litter, which builds fertility.
//  - CLIMATE per tile: temperature falls with height and toward the poles; sunlight with the slope's aspect and with the shade
//    of the cover already there.
//  - A KIND'S PREFERENCES (best acidity, fertility, salt, wetness, warmth, light and how wide it tolerates each) are inherited:
//    walked down its ancestry from the root, each ancestor shifting them a little by a draw of its own, so lineages that are
//    close prefer alike. How wide it tolerates is its flexibility.
//  - EACH SEASON a tile's cover grows toward what the ground can carry, in proportion to how well the kind fits and how crowded
//    it is; sets fruit in summer (a bud-bearing habit), stores in autumn (a stored-root habit), drops seed, and in winter loses
//    what the cold takes. Seed travels by wind (downwind, farther if light), water (down the slope and along rivers), animals
//    (fruit eaten and dropped where eaters range) and gravity, and takes where it lands only if the ground fits.
// Selection among kinds is not drawn: a kind flourishes where it fits and loses where it does not. The preference drift, the
// response curves and all rates are engine posits. Draws come from their own hash stream; a world with this off is unchanged.
import { INTERACT, record, relations, type Ledger } from './interactions';
import { hash } from './library';
import { SEASONS, SEASON_TICKS, weatherAt } from './hydrology'; import { CALENDAR, calendarOf, quarterOf, temperatureAt } from './calendar';
import type { NativeCivilization } from './native-civilization';
import { mapOf, LAYERS, type WorldMap } from './native-map';

const ADAPT = 0.7;
/** Being eaten (engine posits, default off): plants are grazed where eaters live (a pressure that falls off with distance from each eater's ground, scaled by how much it eats). What a kind's chemistry and tissue make of it (toxin, fibre) protects it, and carrying that costs growth. Nothing says defence wins: it pays only where grazing is heavy and costs where it is light. */
export const HERB = { on: false, RATE: 0.12, RADIUS: 10, COST: 0.4, /** what a kind is like to eat; set by native-ecology (importing native-preparation here would make a cycle) */ quality: undefined as ((w: NativeCivilization, id: string) => { toxin: number; fiber: number }) | undefined };
/** The plant layer feeds the site layer (engine posits, default off; needs FLORA.on): a site's standing plant food is pulled toward what the tiles around it carry, the cover of the kinds there plus the fruit hanging on them, so grazing, seasons and spoilage reach what people and grazers find. Off: the site grows its own plant number, as before. */
export const FEED = { on: false, PULL: 0.3, R: 6, FRUIT: 1.5, COVER: 1.6 };
/** Pollination (engine posits, default off): a fruiting kind sets fruit as far as something carried its pollen. The carriers are the small, mobile eaters near the tile (a pressure that falls off with distance), active only when it is warm enough (insects are cold-blooded). How much a kind needs them follows how its lineage mates: carried by vectors (full need), broadcast (little: wind or water), else partial. Nothing says which insect serves which plant; a kind with no carriers near sets only FLOOR of its fruit. */
export const POLL = { on: false, /** share of the fruit a pollinator gains the plant that the plant pays it as nectar (0 = no reward; >0 changes the fruit crop and gives the carrier something) */ NECTAR: 0, R: 8, K: 1.2, FLOOR: 0.15, COLD: 0.3, WIDTH: 0.3 };
/** Plants near their own kind (engine posits, default off; the plant side of parasites and pathogens, after the Janzen-Connell idea from the literature, which is contested): enemies that build up where a kind is dense (its own cover on the tile and its four neighbours) kill adults there at RATE and seedlings at G, so seed that lands away from its parent does better. Nothing says what the kind is; it applies to all alike. */
export const STAND = { on: false, RATE: 0.25, G: 1.0 };
export const FLORA = { on: false, GROW: 0.35, DIE: 0.25, SEEDING: 0.5, DECAY: 0.6, LITTER: 0.02 };
/** Decomposers (engine posits, default off; needs FLORA.on): litter does not fertilise the ground by itself. A recycler lineage breaks it down within R tiles of where it lives (plus a background rate from weather alone); what it frees is humus, which is what fertilises. BASE and REACH are per-step shares of the litter on a tile; wet and warm ground works faster; with CALENDAR on the rate scales with the world's own decay rate (rapid weathering faster, glass-static slower). YIELD is the share of what is broken down that returns as humus; the rest is what the recycler lives on. LEACH is humus lost each step. */
export const DECOMP = { on: false, BASE: 0.01, REACH: 0.12, R: 8, YIELD: 0.8, LEACH: 0.995, WEATHER: 0.995 };
/** Fungal network (engine posits, default off; needs FLORA.on and DECOMP.on). Mycelium is seeded around the recycler lineages (INOC per step by their reach), spreads to neighbouring ground (SPREAD), grows on the litter and humus there where it is wet and warm (G) and dies back (DIE). Where it stands it (a) breaks litter down as if a recycler were there (D), (b) carries humus between the tiles it joins, from rich to poor, in proportion to the thinner of the two stands (T), and (c) takes a share of the plant's growth as the price (COST). Plants thus gain where the network feeds them and lose where it only draws on them; that is read from the ledger, not assigned. Benefit is counted in humus and cost in growth, one for one (posit). */
export const FUNG = { on: false, G: 0.5, DIE: 0.05, SPREAD: 0.15, INOC: 0.02, T: 0.3, COST: 0.15, D: 1.0 };
export interface Flora { tick: number; myc?: Float32Array; humus?: Float32Array; ab: Record<string, Float32Array>; fruit: Record<string, Float32Array>; seed: Record<string, Float32Array>; litter: Float32Array; reach: Record<string, number>; /** interaction ledger (interactions.ts) */ ix?: Ledger }
export const cloneFlora = (f: Flora | undefined): Flora | undefined => f && ({ tick: f.tick, humus: f.humus && Float32Array.from(f.humus), myc: f.myc && Float32Array.from(f.myc), litter: Float32Array.from(f.litter), reach: { ...f.reach }, ix: f.ix && JSON.parse(JSON.stringify(f.ix)), ab: Object.fromEntries(Object.entries(f.ab).map(([k, a]) => [k, Float32Array.from(a)])), fruit: Object.fromEntries(Object.entries(f.fruit).map(([k, a]) => [k, Float32Array.from(a)])), seed: Object.fromEntries(Object.entries(f.seed).map(([k, a]) => [k, Float32Array.from(a)])) }) as Flora;

const c01 = (x: number) => Math.max(0, Math.min(1, x));
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 10000) / 10000;

export interface Soil { ph: number; fert: number; salt: number }
const REGIME: Record<string, Soil> = { 'carbon-neutral': { ph: 0.5, fert: 0, salt: 0 }, 'silica-heavy': { ph: 0.35, fert: -0.1, salt: 0 }, 'ferrous-alkaline': { ph: 0.72, fert: 0.05, salt: 0.05 }, 'evaporite-brine': { ph: 0.62, fert: -0.05, salt: 0.25 } };
/** The chemistry of the ground at a tile, before any litter. */
export function soilAt(w: NativeCivilization, m: WorldMap, i: number): Soil {
  const base = REGIME[(w.descent.pav as { mineralPrecipitation?: string }).mineralPrecipitation ?? 'carbon-neutral'] ?? REGIME['carbon-neutral']!, layer = LAYERS[m.strata[i]!]!, wet = m.wet[i]!, h = m.height[i]!;
  let ph = 0.5 + (base.ph - 0.5), fert = 0.35 + base.fert, salt = base.salt;
  if (layer === 'ash') { fert += 0.35; ph += 0.1; } else if (layer === 'orogen') { fert -= 0.2; ph -= 0.05; } else if (layer === 'bedrock') fert -= 0.3; else if (layer === 'gravel') fert -= 0.2; else if (layer === 'sand') { fert -= 0.15; ph -= 0.05; } else if (layer === 'clay') { fert += 0.12; ph += 0.05; }
  ph -= 0.25 * wet; fert -= 0.08 * wet; // rain leaches bases
  if (h < 0.4 && Math.log1p(m.acc[i]!) > 2.2) fert += 0.2; // silt settles where much water slows
  salt += (base.salt > 0 ? 0.5 : 0.08) * (1 - wet) * (1 - h); // basins that dry leave salt
  return { ph: c01(ph), fert: c01(fert), salt: c01(salt) };
}
export interface Pref { ph: number; fert: number; salt: number; wet: number; warm: number; light: number; width: number }
const prefCache = new WeakMap<object, Map<string, Pref>>();
/** What a kind likes, walked down its ancestry: each ancestor shifts it a little. */
export function prefOf(w: NativeCivilization, id: string): Pref {
  let c = prefCache.get(w.descent.radiation.nodes); if (!c) { c = new Map(); prefCache.set(w.descent.radiation.nodes, c); }
  const hit = c.get(id); if (hit) return hit;
  const by = new Map(w.descent.radiation.nodes.map(n => [n.id, n])), chain: string[] = []; for (let n = by.get(id); n && chain.length < 4000; n = by.get(n.parents[0] ?? '')) chain.push(n.id);
  const p = { ph: 0.5, fert: 0.5, salt: 0.1, wet: 0.5, warm: 0.55, light: 0.6 };
  for (const a of chain.reverse()) for (const k of Object.keys(p) as (keyof typeof p)[]) p[k] = c01(p[k] + (u(w.descent.seed, 'pref', a, k) - 0.5) * 0.12);
  // A lineage is adapted to the ground it descended on: drift is pulled toward what its home tile is like (selection over its history there).
  const m = mapOf(w), home = m.kinds.find(k => k.id === id);
  if (home) { const i = home.ty * m.w + home.tx, h = hereOf(w, m, i, soilAt(w, m, i), 0, { temperature: 0.5 }, 0.3); for (const k of ['ph', 'fert', 'salt', 'wet', 'warm', 'light'] as const) p[k] = c01(ADAPT * h[k] + (1 - ADAPT) * p[k]); }
  const n = by.get(id), pref: Pref = { ...p, width: 0.18 + 0.3 * (n?.traits.flexibility ?? 0.4) };
  c.set(id, pref); return pref;
}
const fit = (x: number, o: number, s: number) => Math.exp(-0.5 * ((x - o) / s) ** 2);
export interface Here { ph: number; fert: number; salt: number; wet: number; warm: number; light: number }
export const fitOf = (p: Pref, e: Here) => Math.pow(fit(e.ph, p.ph, p.width) * fit(e.fert, p.fert, p.width * 1.3) * fit(e.salt, p.salt, p.width * 0.6) * fit(e.wet, p.wet, p.width) * fit(e.warm, p.warm, p.width * 0.8) * fit(e.light, p.light, p.width * 1.4), 0.5);

const nodeIdx = new WeakMap<object, Map<string, import('./descent-types').EcologicalNode>>();
const nodeOf = (w: NativeCivilization, id: string) => { let c = nodeIdx.get(w.descent.radiation.nodes); if (!c) { c = new Map(w.descent.radiation.nodes.map(n => [n.id, n])); nodeIdx.set(w.descent.radiation.nodes, c); } return c.get(id); };
const plantsOf = (w: NativeCivilization) => w.descent.radiation.nodes.filter(n => n.extinctAt === undefined && n.niche === 'harvester');
let soilMemo: { m: WorldMap; s: Soil[] } | undefined;
const soils = (w: NativeCivilization, m: WorldMap) => { if (soilMemo?.m === m) return soilMemo.s; const s = Array.from({ length: m.w * m.h }, (_, i) => soilAt(w, m, i)); soilMemo = { m, s }; return s; };

export function beginFlora(w: NativeCivilization, m = mapOf(w)): Flora {
  const N = m.w * m.h, f: Flora = { tick: 0, litter: new Float32Array(N), ab: {}, fruit: {}, seed: {}, reach: {} };
  for (const n of plantsOf(w)) {
    const ab = (f.ab[n.id] = new Float32Array(N)); f.fruit[n.id] = new Float32Array(N); f.seed[n.id] = new Float32Array(N);
    const k = m.kinds.find(x => x.id === n.id); if (!k) continue; // the kind begins where its lineage was placed, and spreads from there
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = k.tx + dx, y = k.ty + dy; if (x >= 0 && y >= 0 && x < m.w && y < m.h && !m.sea[y * m.w + x]) ab[y * m.w + x] = 0.1; }
  }
  return f;
}
/** The tile's climate at a tick: warmth falls with height and toward the poles; light with aspect and with the cover's shade. */
export function hereOf(w: NativeCivilization, m: WorldMap, i: number, soil: Soil, litter: number, wx: { temperature: number }, shade: number): Here {
  const x = i % m.w, y = (i / m.w) | 0, h = m.height[i]!, east = m.height[y * m.w + Math.min(m.w - 1, x + 1)]! - m.height[y * m.w + Math.max(0, x - 1)]!, south = m.height[Math.min(m.h - 1, y + 1) * m.w + x]! - m.height[Math.max(0, y - 1) * m.w + x]!;
  const warm = c01(wx.temperature - 0.35 * Math.max(0, h - m.seaLevel) - 0.3 * Math.abs(y / m.h - 0.5) * 2 + 0.2), aspect = -(0.6 * south + 0.3 * east) * 8;
  return { ph: soil.ph, fert: c01(soil.fert + litter), salt: soil.salt, wet: m.wet[i]!, warm, light: c01(0.75 + aspect - 0.4 * shade) };
}
/** Read-only instrument: when on, each step logs [tick, total fruit on the map]. */
export const FRUIT_PROBE = { on: false, log: [] as [number, number][] };
/** One ecology step (ECO_STEP ticks) of every plant kind over the whole map. */
export function stepFlora(w: NativeCivilization, tick: number) {
  const m = mapOf(w), N = m.w * m.h; const f = (w.flora ??= beginFlora(w, m)); f.tick = tick;
  const wx = weatherAt(tick, w.descent.seed, 0.5), season = SEASONS[CALENDAR.on ? quarterOf(tick, w.descent.seed) : Math.floor(tick / SEASON_TICKS) % 4]!, S = soils(w, m), rot = CALENDAR.on ? calendarOf(w.descent.seed).rot : 0, cal = CALENDAR.on ? { t: temperatureAt(tick, w.descent.seed), d: temperatureAt(tick, w.descent.seed) - temperatureAt(tick - 40, w.descent.seed) } : undefined, kinds = plantsOf(w), by = new Map(kinds.map(k => [k.id, k]));
  const eaters = m.kinds.filter(k => k.niche === 'ingestor');
  const total = new Float32Array(N); for (const k of kinds) { const a = f.ab[k.id]!; for (let i = 0; i < N; i++) total[i]! += a[i]!; }
  const next: Record<string, Float32Array> = {}, seedIn: Record<string, Float32Array> = {};
  for (const k of kinds) { next[k.id] = Float32Array.from(f.ab[k.id]!); seedIn[k.id] = new Float32Array(N); }
  const dx = Math.sin((wx.windDeg + 180) * Math.PI / 180), dy = -Math.cos((wx.windDeg + 180) * Math.PI / 180);
  const DC = DECOMP.on, FG = DC && FUNG.on, IX = INTERACT.on, cwe: Record<string, Float32Array> = {}, gwe: Record<string, Float32Array> = {}; if (IX) f.ix ??= {};
  let carry: Float32Array | undefined; const act = POLL.on ? c01((((cal ? cal.t : wx.temperature)) - POLL.COLD) / POLL.WIDTH) : 0, need: Record<string, number> = {};
  if (POLL.on) {
    carry = new Float32Array(N); const R2 = 2 * POLL.R * POLL.R;
    for (const e of eaters) { const nd = nodeOf(w, e.id); if (!nd || nd.traits.size >= 0.35 || nd.traits.mobility <= 0.2) continue; const eff = nd.traits.mobility * (0.5 + nd.traits.sensing), cw = IX ? (cwe[e.id] = new Float32Array(N)) : undefined; for (let i = 0; i < N; i++) { const dx = (i % m.w) - e.tx, dy = ((i / m.w) | 0) - e.ty; if (dx * dx + dy * dy < 4 * R2) { const c = eff * Math.exp(-(dx * dx + dy * dy) / R2); carry[i]! += c; if (cw) cw[i] = c; } } }
    for (const k of kinds) { const md = (nodeOf(w, k.id) as any)?.mating?.mode; need[k.id] = md === 'vector' ? 1 : md === 'broadcast' ? 0.15 : 0.4; }
  }
  let rfield: Float32Array | undefined; const rwe: Record<string, Float32Array> = {};
  if (DC) {
    f.humus ??= new Float32Array(N); if (FG) f.myc ??= new Float32Array(N); rfield = new Float32Array(N); const R2 = 2 * DECOMP.R * DECOMP.R;
    for (const e of m.kinds.filter(k => k.niche === 'recycler')) { const rw = (IX || FG) ? (rwe[e.id] = new Float32Array(N)) : undefined; for (let i = 0; i < N; i++) { const dx = (i % m.w) - e.tx, dy = ((i / m.w) | 0) - e.ty; if (dx * dx + dy * dy < 4 * R2) { const g = Math.exp(-(dx * dx + dy * dy) / R2); rfield[i]! += g; if (rw) rw[i] = g; } } }
  }
  let graze: Float32Array | undefined, prot: Record<string, number> = {};
  if (HERB.on) {
    graze = new Float32Array(N); const R2 = 2 * HERB.RADIUS * HERB.RADIUS;
    for (const e of eaters) { const ing = nodeOf(w, e.id)?.traits.ingestion ?? 0.3, gw = IX ? (gwe[e.id] = new Float32Array(N)) : undefined; for (let i = 0; i < N; i++) { const dx = (i % m.w) - e.tx, dy = ((i / m.w) | 0) - e.ty; if (dx * dx + dy * dy < 4 * R2) { const g = ing * Math.exp(-(dx * dx + dy * dy) / R2); graze[i]! += g; if (gw) gw[i] = g; } } }
    for (const k of kinds) { const q = HERB.quality?.(w, k.id) ?? { toxin: 0, fiber: 0 }; prot[k.id] = Math.min(0.9, 1.2 * q.toxin + 0.5 * q.fiber); }
  }
  for (let i = 0; i < N; i++) {
    if (m.sea[i]) continue;
    const here = hereOf(w, m, i, S[i]!, DC ? f.humus![i]! : f.litter[i]!, wx, Math.min(1, total[i]!)), cap = Math.max(0.05, c01(0.25 + 0.9 * here.fert) * (0.35 + 0.8 * here.wet) * (0.5 + 0.5 * here.light));
    for (const k of kinds) {
      const p = prefOf(w, k.id), fi = fitOf(p, here), a = f.ab[k.id]![i]!, nx = next[k.id]!, fr = f.fruit[k.id]!, sd = f.seed[k.id]!;
      let v = a;
      const nbr = STAND.on ? ((i % m.w > 0 ? f.ab[k.id]![i - 1]! : 0) + (i % m.w < m.w - 1 ? f.ab[k.id]![i + 1]! : 0) + (i >= m.w ? f.ab[k.id]![i - m.w]! : 0) + (i + m.w < N ? f.ab[k.id]![i + m.w]! : 0)) / 4 : 0, kin = STAND.on ? (a + nbr) / 2 : 0;
      // germination: seed that has fallen here takes up the room that is left, as well as the ground fits
      const room = Math.max(0, cap - total[i]!); if (sd[i]! > 0) { v += Math.min(sd[i]!, 0.08) * fi * Math.min(1, room * 4) * (STAND.on ? 1 - Math.min(0.9, STAND.G * kin) : 1); sd[i]! *= FLORA.DECAY; }
      if (a > 0) {
        if (cal ? cal.t < 0.35 : season === 'winter') v -= a * FLORA.DIE * Math.max(0, p.warm - here.warm - 1.2 * p.width) * 2; // cold only hurts what is colder than it can stand
        else v += FLORA.GROW * fi * a * (1 - total[i]! / cap) - FLORA.DIE * (1 - fi) * a * 0.5;
        const habit = (k.parts as string[]).includes('bud'), root = (k.parts as string[]).includes('store');
        if (cal ? cal.d > -0.01 && here.warm >= p.warm - p.width : season === 'summer') { if (habit) { const pf = carry ? 1 - need[k.id]! * (1 - (POLL.FLOOR + (1 - POLL.FLOOR) * (1 - Math.exp(-POLL.K * carry[i]! * act)))) : 1; fr[i]! = Math.min(1, fr[i]! + 0.4 * a * fi * pf); if (IX && carry && carry[i]! > 0) { const pf0 = 1 - need[k.id]! * (1 - POLL.FLOOR), gain = 0.4 * a * fi * (pf - pf0); if (gain > 0) for (const id in cwe) record(f.ix, id, k.id, 'pollination', 0, gain * cwe[id]![i]! / carry[i]!); } if (POLL.NECTAR > 0 && carry && carry[i]! > 0) { const pf0 = 1 - need[k.id]! * (1 - POLL.FLOOR), gain = 0.4 * a * fi * (pf - pf0), cost = Math.min(fr[i]!, POLL.NECTAR * gain); if (cost > 0) { fr[i]! -= cost; if (IX) for (const id in cwe) { const sh = cwe[id]![i]! / carry[i]!; record(f.ix, id, k.id, 'nectar', cost * sh, -cost * sh); } } } } }
        if (cal ? (cal.d < -0.01 || fr[i]! >= 1) : season === 'autumn') { // fruit ripens and falls; the plant sheds litter and stores
          const crop = fr[i]!; if (crop > 0.01) { disperse(w, m, f, k.id, i, crop * FLORA.SEEDING, wx, dx, dy, eaters, seedIn[k.id]!, tick); fr[i]! = 0; }
          if (!habit) disperse(w, m, f, k.id, i, a * fi * 0.15 * FLORA.SEEDING, wx, dx, dy, eaters, seedIn[k.id]!, tick); // plants without fruit shed bare seed
          f.litter[i]! = Math.min(0.3, f.litter[i]! + FLORA.LITTER * a);
          if (root) fr[i]! = Math.min(1, fr[i]! + 0.15 * a * fi); // a store is filled, not dropped
        }
      }
      if (STAND.on) v -= STAND.RATE * a * kin;
      if (cal) fr[i]! *= 1 - rot; // fruit spoils at the world's own decay rate
      if (FG && f.myc![i]! > 0.01 && a > 0) { const c = FUNG.COST * f.myc![i]! * a * fi * FLORA.GROW; v -= c; if (IX) for (const id in rwe) { const sh = rfield![i]! > 1e-3 ? rwe[id]![i]! / rfield![i]! : 1 / Math.max(1, Object.keys(rwe).length); record(f.ix, id, k.id, 'carbon', c * sh, -c * sh); } }
      if (graze) { if (IX && graze[i]! > 0) { const L = HERB.RATE * Math.min(2, graze[i]!) * (1 - prot[k.id]!) * a; if (L > 0) for (const id in gwe) record(f.ix, id, k.id, 'grazing', L * gwe[id]![i]! / graze[i]!, -(L * gwe[id]![i]! / graze[i]!)); } v -= HERB.RATE * Math.min(2, graze[i]!) * (1 - prot[k.id]!) * a; v -= FLORA.GROW * HERB.COST * prot[k.id]! * a * fi; }
      nx[i] = c01(v);
    }
  }
  for (const k of kinds) { f.ab[k.id] = next[k.id]!; const sd = f.seed[k.id]!, si = seedIn[k.id]!; for (let i = 0; i < N; i++) sd[i]! += si[i]!; if (by.get(k.id)) { let c = 0; for (let i = 0; i < N; i++) if (next[k.id]![i]! > 0.05) c++; f.reach[k.id] = c; } }
  if (DC) {
    const tw = cal ? cal.t : wx.temperature, speed = cal ? calendarOf(w.descent.seed).rot / 0.2 : 1, hu = f.humus!;
    for (let i = 0; i < N; i++) {
      if (m.sea[i]) continue; const L = f.litter[i]!; if (L <= 0 && hu[i]! <= 0) continue;
      const rate = c01((DECOMP.BASE + DECOMP.REACH * Math.min(2, rfield![i]! + (FG ? FUNG.D * f.myc![i]! : 0))) * speed * m.wet[i]! * c01(tw + 0.2)), moved = L * rate;
      f.litter[i]! = (L - moved) * DECOMP.WEATHER; hu[i]! = Math.min(1, (hu[i]! + moved * DECOMP.YIELD) * DECOMP.LEACH);
      if (IX && moved > 0 && rfield![i]! > 0) { let tot = 0; for (const k of kinds) tot += f.ab[k.id]![i]!; for (const id in rwe) { const sh = rwe[id]![i]! / rfield![i]!, taken = moved * (1 - DECOMP.YIELD) * sh; for (const k of kinds) { const cs = tot > 0 ? f.ab[k.id]![i]! / tot : 0; if (cs > 0) record(f.ix, id, k.id, 'decomposition', taken * cs, moved * DECOMP.YIELD * sh * cs); } } }
    }
    if (FG) {
      const my = f.myc!, nm = new Float32Array(N), dh = new Float32Array(N), nrec = Math.max(1, Object.keys(rwe).length);
      for (let i = 0; i < N; i++) {
        if (m.sea[i]) continue; const x = i % m.w; let nb = 0, c = 0;
        if (x > 0 && !m.sea[i - 1]) { nb += my[i - 1]!; c++; } if (x < m.w - 1 && !m.sea[i + 1]) { nb += my[i + 1]!; c++; } if (i >= m.w && !m.sea[i - m.w]) { nb += my[i - m.w]!; c++; } if (i + m.w < N && !m.sea[i + m.w]) { nb += my[i + m.w]!; c++; }
        const v0 = my[i]! + (c ? FUNG.SPREAD * (nb / c - my[i]!) : 0), food = c01((f.litter[i]! + hu[i]!) * 4), g = FUNG.G * food * m.wet[i]! * c01(tw + 0.2);
        nm[i] = c01(v0 + g * (1 - v0) - FUNG.DIE * v0 + FUNG.INOC * Math.min(1, rfield![i]!));
        const right = x < m.w - 1 && !m.sea[i + 1] ? i + 1 : -1, down = i + m.w < N && !m.sea[i + m.w] ? i + m.w : -1;
        for (const j of [right, down]) if (j >= 0) { const fl = FUNG.T * Math.min(my[i]!, my[j]!) * (hu[i]! - hu[j]!) / 2; dh[i]! -= fl; dh[j]! += fl; }
      }
      for (let i = 0; i < N; i++) { f.myc![i] = nm[i]!; if (dh[i] !== 0) { hu[i]! = Math.max(0, hu[i]! + dh[i]!); if (IX && Math.abs(dh[i]!) > 1e-5) { let tot = 0; for (const k of kinds) tot += f.ab[k.id]![i]!; if (tot > 0) for (const id in rwe) { const sh = rfield![i]! > 1e-3 ? rwe[id]![i]! / rfield![i]! : 1 / nrec; for (const k of kinds) { const cs = f.ab[k.id]![i]! / tot; if (cs > 0) record(f.ix, id, k.id, 'mycorrhiza', 0, dh[i]! * sh * cs); } } } } }
    }
  } else for (let i = 0; i < N; i++) f.litter[i]! *= 0.98;
  if (FRUIT_PROBE.on) { let t = 0; for (const k of kinds) { const fr = f.fruit[k.id]!; for (let i = 0; i < N; i++) t += fr[i]!; } FRUIT_PROBE.log.push([tick, t]); }
}
/** A kind's fruit or bare seed at tile `i` is carried to somewhere else by wind, water, an animal or the slope. */
function disperse(w: NativeCivilization, m: WorldMap, f: Flora, id: string, i: number, amount: number, wx: { strength: number }, dx: number, dy: number, eaters: { tx: number; ty: number }[], into: Float32Array, tick: number) {
  const n = nodeOf(w, id)!, x = i % m.w, y = (i / m.w) | 0, light = 1 - n.traits.size, fruity = (n.parts as string[]).includes('bud');
  const packets = Math.min(4, 1 + Math.floor(amount * 6)), each = amount / packets * 0.5;
  const nearEater = eaters.some(e => Math.hypot(e.tx - x, e.ty - y) < 12);
  for (let k = 0; k < packets; k++) {
    const r = u(w.descent.seed, 'sd', id, i, tick, k), r2 = u(w.descent.seed, 'sd2', id, i, tick, k), r3 = u(w.descent.seed, 'sd3', id, i, tick, k);
    const wind = 0.35 * light, water = m.river[i] ? 0.5 : 0.1, animal = fruity && nearEater ? 0.6 : 0, slope = 0.2, tot = wind + water + animal + slope; let t = r * tot, tx = x, ty = y;
    if ((t -= wind) < 0) { const d = 1 + (3 + 10 * light) * (0.3 + wx.strength) * r2; tx = Math.round(x + dx * d + (r3 - 0.5) * d * 0.6); ty = Math.round(y + dy * d + (r3 - 0.5) * d * 0.6); }
    else if ((t -= water) < 0) { let cx = x, cy = y; for (let s = 0; s < 1 + Math.floor(r2 * 6); s++) { let bx = cx, by = cy, bh = m.height[cy * m.w + cx]!; for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const qx = cx + ox, qy = cy + oy; if (qx < 0 || qy < 0 || qx >= m.w || qy >= m.h) continue; const hq = m.height[qy * m.w + qx]!; if (hq < bh) { bh = hq; bx = qx; by = qy; } } if (bx === cx && by === cy) break; cx = bx; cy = by; } tx = cx; ty = cy; }
    else if ((t -= animal) < 0) { const a = r2 * 6.283, d = 2 + 10 * r3; tx = Math.round(x + Math.cos(a) * d); ty = Math.round(y + Math.sin(a) * d); }
    else { tx = x + (r2 < 0.5 ? 1 : -1); ty = y + (r3 < 0.5 ? 1 : -1); }
    if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h || m.sea[ty * m.w + tx]) continue; into[ty * m.w + tx]! += each;
  }
}
export function floraReport(w: NativeCivilization) {
  const f = w.flora; if (!f) return undefined; const m = mapOf(w), N = m.w * m.h, land = m.sea.reduce((a, s) => a + (s ? 0 : 1), 0);
  const kinds = Object.keys(f.ab).map(id => ({ id, reach: f.reach[id] ?? 0, cover: (() => { let s = 0; for (let i = 0; i < N; i++) s += f.ab[id]![i]!; return +(s / land).toFixed(3); })() }));
  let rich = 0; for (let i = 0; i < N; i++) { let c = 0; for (const id of Object.keys(f.ab)) if (f.ab[id]![i]! > 0.05) c++; rich += c; }
  return { land, kinds, meanRichness: +(rich / land).toFixed(2), relations: relations(f.ix) };
}

/** Cover and fruit within FEED.R tiles of a site (mean per land tile), from the plant layer. */
export function siteSupply(w: NativeCivilization, siteId: string): { cover: number; fruit: number } | undefined {
  const f = w.flora; if (!f) return undefined; const m = mapOf(w), st = m.sites.find(x => x.id === siteId); if (!st) return undefined;
  let n = 0, cover = 0, fruit = 0;
  for (let y = Math.max(0, st.ty - FEED.R); y <= Math.min(m.h - 1, st.ty + FEED.R); y++) for (let x = Math.max(0, st.tx - FEED.R); x <= Math.min(m.w - 1, st.tx + FEED.R); x++) {
    const i = y * m.w + x; if (m.sea[i]) continue; n++;
    let c = 0, fr = 0; for (const id of Object.keys(f.ab)) { c += f.ab[id]![i]!; fr += f.fruit[id]?.[i] ?? 0; } cover += Math.min(1, c); fruit += Math.min(1, fr);
  }
  return n ? { cover: cover / n, fruit: fruit / n } : { cover: 0, fruit: 0 };
}

/**
 * Niche census (read-only instrument, no switch needed): which lineages exist and which standing resources nothing is using.
 * A resource counts as unused where it stands and no lineage that could take it is in reach (the same reach the dynamics use).
 */
/** Humus and litter on land, mean per tile (instrument). */
export function soilReport(w: NativeCivilization) { const f = w.flora, m = mapOf(w); if (!f) return undefined; let n = 0, l = 0, h = 0, my = 0, net = 0, hs = 0, h2 = 0; for (let i = 0; i < m.w * m.h; i++) { if (m.sea[i]) continue; n++; l += f.litter[i]!; const x = f.humus?.[i] ?? 0; h += x; h2 += x * x; if ((f.myc?.[i] ?? 0) > 0.05) net++; my += f.myc?.[i] ?? 0; } hs = Math.sqrt(Math.max(0, h2 / n - (h / n) ** 2)); return { litter: +(l / n).toFixed(4), humus: +(h / n).toFixed(4), humusSd: +hs.toFixed(4), mycelium: +(my / n).toFixed(4), networkShare: +(net / n).toFixed(3) }; }

/** Per-tile view (instrument): for land tiles in the poorest third by bare-soil fertility, and for all land, mean fertility (soil + humus) and plant cover, split by whether mycelium stands there. */
export function tileReport(w: NativeCivilization) {
  const f = w.flora; if (!f) return undefined; const m = mapOf(w), S = soils(w, m), N = m.w * m.h, ids = Object.keys(f.ab), land: number[] = [];
  for (let i = 0; i < N; i++) if (!m.sea[i]) land.push(i);
  const sorted = [...land].sort((a, b) => S[a]!.fert - S[b]!.fert), poor = new Set(sorted.slice(0, Math.floor(sorted.length / 3)));
  const acc = (set: (i: number) => boolean) => { const g = { net: [0, 0, 0], off: [0, 0, 0] }; for (const i of land) { if (!set(i)) continue; let c = 0; for (const id of ids) c += f.ab[id]![i]!; const fert = Math.min(1, S[i]!.fert + (f.humus?.[i] ?? 0)), k = (f.myc?.[i] ?? 0) > 0.05 ? g.net : g.off; k[0]!++; k[1]! += fert; k[2]! += Math.min(1, c); } const r = (k: number[]) => ({ n: k[0], fert: k[0] ? +(k[1]! / k[0]!).toFixed(3) : null, cover: k[0] ? +(k[2]! / k[0]!).toFixed(3) : null }); return { network: r(g.net), none: r(g.off) }; };
  return { all: acc(() => true), poorThird: acc(i => poor.has(i)) };
}

/**
 * Stature (read-time classifier, no switch): what the descent already gives a plant lineage that bears on height. A plant's stature
 * is its body size, raised by how much it branches (size x (0.5 + 0.5 branching)); a tile's canopy is the cover-weighted stature of
 * what stands there. Nothing is assigned: size, branching and parts are inherited traits and body plan. Reported: the spread of stature
 * among live plant lineages, and how much land carries a canopy above CANOPY (tall cover), and how much of the cover is tall.
 */
export const CANOPY = 0.35;
export function statureReport(w: NativeCivilization) {
  const f = w.flora, nodes = w.descent.radiation.nodes.filter(n => n.extinctAt === undefined && n.niche === 'harvester');
  const st = (n: typeof nodes[number]) => n.traits.size * (0.5 + 0.5 * n.traits.branching);
  const lineages = nodes.map(n => ({ id: n.id, size: +n.traits.size.toFixed(2), branching: +n.traits.branching.toFixed(2), stature: +st(n).toFixed(2), habitat: (n as any).habitat, parts: (n.parts as string[]).filter(p => ['stalk', 'branch', 'crown', 'root', 'store'].includes(p)).length }));
  const stat = lineages.map(l => l.stature).sort((a, b) => a - b), q = (p: number) => stat.length ? stat[Math.min(stat.length - 1, Math.floor(p * stat.length))]! : 0;
  const dry = lineages.filter(l => (l.habitat ?? 1) >= 0.5), sz = dry.map(l => l.size).sort((a, b) => a - b), qs = (p: number) => sz.length ? sz[Math.min(sz.length - 1, Math.floor(p * sz.length))]! : null;
  const out: Record<string, unknown> = { dryPlants: dry.length, drySize: { p10: qs(0.1), median: qs(0.5), p90: qs(0.9), atCeiling: sz.filter(x => x >= 0.95).length }, plants: nodes.length, stature: { min: q(0), median: q(0.5), p90: q(0.9), max: stat[stat.length - 1] ?? 0 }, tall: lineages.filter(l => l.stature >= CANOPY).length };
  if (!f) return out;
  const m = mapOf(w), N = m.w * m.h, by = new Map(nodes.map(n => [n.id, st(n)])); let land = 0, covered = 0, forest = 0, tallCover = 0, allCover = 0;
  for (let i = 0; i < N; i++) { if (m.sea[i]) continue; land++; let c = 0, cs = 0; for (const id of Object.keys(f.ab)) { const a = f.ab[id]![i]!, s = by.get(id) ?? 0; c += a; cs += a * s; if (s >= CANOPY) tallCover += a; allCover += a; } if (c > 0.05) { covered++; if (cs / c >= CANOPY && c > 0.3) forest++; } }
  out['land'] = { covered: +(covered / land).toFixed(3), forestShare: +(forest / land).toFixed(4), tallShareOfCover: +(tallCover / Math.max(1e-9, allCover)).toFixed(3) };
  out['sites'] = m.sites.map(s2 => { let n = 0, fo = 0; for (let y = Math.max(0, s2.ty - 6); y <= Math.min(m.h - 1, s2.ty + 6); y++) for (let x = Math.max(0, s2.tx - 6); x <= Math.min(m.w - 1, s2.tx + 6); x++) { const i = y * m.w + x; if (m.sea[i]) continue; n++; let c = 0, cs = 0; for (const id of Object.keys(f.ab)) { const a = f.ab[id]![i]!; c += a; cs += a * (by.get(id) ?? 0); } if (c > 0.3 && cs / c >= CANOPY) fo++; } return { forest: n ? +(fo / n).toFixed(3) : 0, people: w.people.filter(q => q.diedAt === undefined && q.siteId === s2.id).length }; });
  return out;
}

export function censusReport(w: NativeCivilization) {
  const f = w.flora, m = mapOf(w), nodes = w.descent.radiation.nodes.filter(n => n.extinctAt === undefined);
  const byNiche: Record<string, number> = {}; for (const n of nodes) byNiche[n.niche] = (byNiche[n.niche] ?? 0) + 1;
  const ing = nodes.filter(n => n.niche === 'ingestor'), tr = (n: typeof nodes[number]) => n.traits;
  const sessile = ing.filter(n => tr(n).mobility <= 0.2), carriers = ing.filter(n => tr(n).size < 0.35 && tr(n).mobility > 0.2), large = ing.filter(n => tr(n).size >= 0.35 && tr(n).mobility > 0.2);
  const out: Record<string, unknown> = { niches: byNiche, ingestors: { total: ing.length, sessile: sessile.length, smallMobile: carriers.length, largeMobile: large.length, sessileIds: sessile.map(n => ({ id: n.id, ingestion: +tr(n).ingestion.toFixed(2), size: +tr(n).size.toFixed(2), pop: n.population })).slice(0, 5) } };
  if (!f) return out;
  const N = m.w * m.h, ids = Object.keys(f.ab), eaters = m.kinds.filter(k => k.niche === 'ingestor'), sites = m.sites;
  const near = (i: number, pts: { tx: number; ty: number }[], r: number) => { const x = i % m.w, y = (i / m.w) | 0; return pts.some(p => (p.tx - x) ** 2 + (p.ty - y) ** 2 <= r * r); };
  let land = 0, cover = 0, ungrazed = 0, litterTiles = 0, litter = 0, fruit = 0, fruitFar = 0;
  for (let i = 0; i < N; i++) {
    if (m.sea[i]) continue; land++;
    let c = 0, fr = 0; for (const id of ids) { c += f.ab[id]![i]!; fr += f.fruit[id]?.[i] ?? 0; }
    if (c > 0.05) { cover++; if (!near(i, eaters, 2 * HERB.RADIUS)) ungrazed++; }
    if (f.litter[i]! > 0.05) litterTiles++; litter += f.litter[i]!;
    fruit += fr; if (fr > 0.02 && !near(i, sites, FEED.R)) fruitFar += fr;
  }
  out['resources'] = {
    land, plantCoverShare: +(cover / land).toFixed(3), coverBeyondAnyGrazer: +(ungrazed / Math.max(1, cover)).toFixed(3),
    litterTilesShare: +(litterTiles / land).toFixed(3), recyclers: byNiche['recycler'] ?? 0, soil: soilReport(w), tiles: tileReport(w), stature: statureReport(w),
    fruitPerLandTile: +(fruit / land).toFixed(4), fruitBeyondAnySite: +(fruitFar / Math.max(1e-9, fruit)).toFixed(3),
  };
  return out;
}
