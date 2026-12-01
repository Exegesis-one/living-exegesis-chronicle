// Stands of plants grown rather than scattered. The world records how thick each kind is on each map tile (native-flora.ts); this lays individual plants into a territory
// by living out their history year by year, from a scatter of founders: they seed downwind (as far as the kind carries, farther in a gale), the seed takes where it lands
// only if the ground there is dry, damp enough and not already shaded by something taller, each year's growth follows that year's weather and the light the plant has,
// and a plant dies of age, of being shaded out, of a dry year on dry ground, or of crowding past what the world's own abundance there allows.
// What is left is a list of plants each with its own record: how old, how tall, how it leans (the wind it grew in), which way its crown reaches (away from the plants that shaded it),
// how many times it forked (good years, as branched as its kind is). Nothing here is saved or drawn from a per-plant gene: the kind's traits are the world's; the individual is what happened to it.
import { hash } from './library';
import { weatherAt, SEASON_TICKS } from './hydrology';

export interface Kind { id: string; size: number; branch: number; reach: number }
export interface Plant { kind: string; gx: number; gz: number; age: number; grown: number; lean: [number, number]; crown: [number, number]; forks: number; parent: number; fruit: boolean }
export interface StandIn {
  seed: number; ticks: number; n: number; S: number; x0: number; y0: number; cols: number; mapW: number; mapH: number;
  kinds: Kind[]; ab: (id: string, cx: number, cy: number) => number; fruit: (id: string, cx: number, cy: number) => number;
  dry: (gx: number, gz: number) => boolean; moist: (gx: number, gz: number) => number; years?: number; max?: number;
}
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
const R = 4; // fine tiles within which one plant shades another

export function standOf(c: StandIn): Plant[] { const it = standSteps(c); let r = it.next(); while (!r.done) r = it.next(); return r.value; }
/** `standOf` in slices (one per simulated year), so a caller on the page can spread it across frames. Same result. */
export function* standSteps(c: StandIn): Generator<void, Plant[]> {
  const years = c.years ?? 70, cap = c.max ?? 1800, by = new Map(c.kinds.map(k => [k.id, k]));
  // The weather of each year: how wet, how windy, which way, and whether it was a dry year.
  const yr = Array.from({ length: years }, (_, y) => {
    let rain = 0, wx = 0, wz = 0, str = 0; for (let q = 0; q < 4; q++) { const wd = weatherAt(c.ticks + 400000 - (years - y) * 4 * SEASON_TICKS + q * SEASON_TICKS, c.seed, 0.5), a = wd.windDeg * Math.PI / 180; rain += wd.sky === 'rain' ? 1 : wd.sky === 'drizzle' ? 0.7 : wd.sky === 'snow' ? 0.5 : 0.25; wx += Math.sin(a) * wd.strength; wz += Math.cos(a) * wd.strength; str = Math.max(str, wd.strength); }
    return { rain: rain / 4, wx: wx / 4, wz: wz / 4, str, dry: rain / 4 < 0.3 };
  });
  const target = (id: string, cx: number, cy: number) => { const a = c.ab(id, cx, cy); return a > 0.1 ? Math.round(2 + a * 9 * (c.S / 6)) : 0; };
  interface P extends Plant { h: number; hmax: number; alive: boolean; good: number; lx: number; lz: number; sx: number; sz: number; sn: number; id: number }
  const P: P[] = []; const cellKey = (cx: number, cy: number, id: string) => `${id}:${cx}:${cy}`; const count = new Map<string, number>();
  const cellOf = (gx: number, gz: number) => [Math.floor(gx / c.S + c.x0), Math.floor(gz / c.S + c.y0)] as const;
  const add = (kind: Kind, gx: number, gz: number, age: number, parent: number) => {
    const [cx, cy] = cellOf(gx, gz), k = cellKey(cx, cy, kind.id); count.set(k, (count.get(k) ?? 0) + 1);
    P.push({ kind: kind.id, gx, gz, age, grown: 0, lean: [0, 0], crown: [0, 0], forks: 0, parent, fruit: false, h: 0.1 + 0.05 * age, hmax: 0.6 + 0.8 * kind.size, alive: true, good: 0, lx: 0, lz: 0, sx: 0, sz: 0, sn: 0, id: P.length });
  };
  // Founders: a quarter of what each cell will carry, scattered on dry ground, already some years old.
  for (let cy = Math.floor(c.y0); cy < Math.floor(c.y0) + c.cols; cy++) for (let cx = Math.floor(c.x0); cx < Math.floor(c.x0) + c.cols; cx++) {
    if (cx < 0 || cy < 0 || cx >= c.mapW || cy >= c.mapH) continue;
    for (const k of c.kinds) { const t = target(k.id, cx, cy), nf = Math.ceil(t * 0.25); for (let i = 0; i < nf && P.length < cap; i++) { const gx = (cx - c.x0 + u(c.seed, 'f', k.id, cx, cy, i, 'x')) * c.S, gz = (cy - c.y0 + u(c.seed, 'f', k.id, cx, cy, i, 'z')) * c.S; if (c.dry(gx, gz)) add(k, gx, gz, Math.floor(u(c.seed, 'f', k.id, cx, cy, i, 'a') * 30), -1); } }
  }
  for (let y = 0; y < years; y++) {
    yield;
    const w = yr[y]!, grid = new Map<number, number[]>(); const gk = (x: number, z: number) => Math.floor(x / R) * 4096 + Math.floor(z / R);
    for (const p of P) if (p.alive) { const k = gk(p.gx, p.gz); (grid.get(k) ?? grid.set(k, []).get(k)!).push(p.id); }
    const near = (p: P, f: (q: P, d: number) => void) => { const bx = Math.floor(p.gx / R), bz = Math.floor(p.gz / R); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const id of grid.get((bx + a) * 4096 + bz + b) ?? []) { const q = P[id]!; if (q !== p && q.alive) { const d = Math.hypot(q.gx - p.gx, q.gz - p.gz); if (d < R) f(q, d); } } };
    const born: [Kind, number, number, number][] = [];
    for (const p of P) {
      if (!p.alive) continue; const kind = by.get(p.kind)!, moist = c.moist(p.gx, p.gz); p.age++;
      // light: the more taller plants about it, the less; growth follows the year's rain on the ground's own dampness and that light.
      let shade = 0, sx = 0, sz = 0; near(p, (q, d) => { if (q.h > p.h * 1.15) { shade += 1 - d / R; sx += (q.gx - p.gx) / (d || 1); sz += (q.gz - p.gz) / (d || 1); } });
      const light = 1 / (1 + 0.6 * shade), water = Math.min(1.2, 0.35 + 0.65 * moist + 0.5 * w.rain), gr = 0.16 * water * light * (1 - p.h / p.hmax);
      p.h += gr; if (water > 0.8 && light > 0.7) p.good += 1; p.lx += w.wx * Math.max(0, 0.2 - p.age * 0.003) * (1 - p.h / p.hmax * 0.5); p.lz += w.wz * Math.max(0, 0.2 - p.age * 0.003) * (1 - p.h / p.hmax * 0.5); p.sx += sx; p.sz += sz; p.sn++;
      // death: age, shading out, a dry year on dry ground, a hard gale on something tall and leaning, crowding past what the ground carries
      const [cx, cy] = cellOf(p.gx, p.gz), over = (count.get(cellKey(cx, cy, p.kind)) ?? 0) > target(p.kind, cx, cy);
      const dieP = 0.004 + (p.age > 60 + 80 * kind.size ? 0.12 : 0) + (light < 0.45 ? 0.05 : 0) + (w.dry ? (1 - moist) * 0.03 : 0) + (w.str > 0.9 && p.h > 0.8 * p.hmax ? 0.015 : 0) + (over ? 0.08 : 0);
      if (u(c.seed, 'd', p.id, y) < dieP) { p.alive = false; count.set(cellKey(cx, cy, p.kind), (count.get(cellKey(cx, cy, p.kind)) ?? 1) - 1); continue; }
      // seed: only once grown to bearing; carried downwind, farther the stronger the wind and the farther the kind's reach, and sometimes anywhere about
      const bearing = p.age >= 5 + 10 * kind.size && p.h > 0.45 * p.hmax;
      if (bearing) { const ns = 1 + Math.floor(u(c.seed, 'n', p.id, y) * (1 + 3 * kind.branch)); for (let i = 0; i < ns; i++) {
        const r1 = u(c.seed, 's1', p.id, y, i), r2 = u(c.seed, 's2', p.id, y, i), r3 = u(c.seed, 's3', p.id, y, i), down = r3 < 0.6, ang = down ? Math.atan2(w.wx, w.wz) + (r2 - 0.5) * 1.6 : r2 * 6.283, dist = (2 + 10 * kind.reach + 6 * w.str) * -Math.log(1 - r1 * 0.98);
        born.push([kind, p.gx + Math.sin(ang) * dist, p.gz + Math.cos(ang) * dist, p.id]); } }
    }
    // germination: dry ground, within what the cell carries, damp enough and not under something much taller
    for (const [kind, gx, gz, par] of born) {
      if (P.length >= cap * 1.6 || gx < 2 || gz < 2 || gx > c.n - 2 || gz > c.n - 2 || !c.dry(gx, gz)) continue;
      const [cx, cy] = cellOf(gx, gz), t = target(kind.id, cx, cy); if (!t || (count.get(cellKey(cx, cy, kind.id)) ?? 0) >= t) continue;
      if (u(c.seed, 'g', P.length, y) > 0.25 + 0.75 * c.moist(gx, gz) * Math.min(1, c.ab(kind.id, cx, cy) * 2)) continue;
      let shaded = 0; const bx = Math.floor(gx / R), bz = Math.floor(gz / R); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const id of grid.get((bx + a) * 4096 + bz + b) ?? []) { const q = P[id]!; if (q.alive && q.h > 0.5 && Math.hypot(q.gx - gx, q.gz - gz) < R * 0.6) shaded++; }
      if (shaded > 1) continue; add(kind, gx, gz, 0, par);
    }
  }
  const out: Plant[] = [];
  for (const p of P) { if (!p.alive) continue; const kind = by.get(p.kind)!, m = Math.hypot(p.sx, p.sz) || 1, spread = Math.min(1, Math.hypot(p.sx, p.sz) / Math.max(1, p.sn) * 2);
    // fruit: where the world kept fruit on this plant's own tile
    const [cx, cy] = cellOf(p.gx, p.gz);
    out.push({ kind: p.kind, gx: p.gx, gz: p.gz, age: p.age, grown: Math.max(0.12, Math.min(1, p.h / p.hmax)), lean: [p.lx, p.lz], crown: [-p.sx / m * spread, -p.sz / m * spread], forks: Math.min(4, Math.floor(kind.branch * p.good / 7)), parent: p.parent, fruit: c.fruit(p.kind, cx, cy) > 0.2 && p.age > 8 }); }
  return out;
}
