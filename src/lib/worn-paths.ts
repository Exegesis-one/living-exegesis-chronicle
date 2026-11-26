import type { NativeCivilization } from './native-civilization';
import type { Shelter } from './native-shelter';
import { isCivic } from './native-shelter';

/** Worn ground, derived at read time from who actually lives where and which
 * shared buildings they use; never saved. A home's residents walk to a hall at
 * their own site, and a workshop's own builders walk to it. Each traveller wears
 * the route once. Without shared buildings there are no paths: nothing is forced.
 * Thresholds are engine posits: 2 travellers wear a trail, 6 make a laid road. */
export const WEAR = { trail: 2, road: 6 };
export interface Trip { from: Shelter; to: Shelter; users: number }

export function tripsOf(w: NativeCivilization, shelters: readonly Shelter[]): Trip[] {
  const homes = shelters.filter(s => !isCivic(s)), civic = shelters.filter(isCivic), out: Trip[] = [];
  const living = w.people.filter(p => p.diedAt === undefined);
  for (const home of homes) {
    const residents = living.filter(p => p.home === home.id);
    if (!residents.length) continue;
    const site = residents[0]!.siteId;
    for (const c of civic) {
      const users = c.kind === 'hall'
        ? residents.filter(p => c.by.some(b => living.find(q => q.id === b)?.siteId === p.siteId) && p.siteId === site).length
        : residents.filter(p => c.by.includes(p.id)).length;
      if (users > 0) out.push({ from: home, to: c, users });
    }
  }
  return out;
}

export interface WornCell { wear: number; step: boolean }
/** Route each trip over a grid by least effort (climb and wet ground cost
 * more), adding its travellers to every cell walked. A cell whose height
 * differs from the previous by at least `terrace` is a step. */
export function wearGrid(n: number, height: (i: number, j: number) => number, wet: (i: number, j: number) => boolean,
  trips: readonly { a: [number, number]; b: [number, number]; users: number }[], terrace: number): Map<string, WornCell> {
  const out = new Map<string, WornCell>();
  for (const t of trips) {
    const route = route_(n, height, wet, t.a, t.b); if (!route) continue;
    for (let k = 0; k < route.length; k++) {
      const [i, j] = route[k]!, key = `${i}:${j}`, prev = route[k - 1];
      const c = out.get(key) ?? { wear: 0, step: false };
      c.wear += t.users;
      if (prev && Math.abs(height(i, j) - height(prev[0], prev[1])) >= terrace) c.step = true;
      out.set(key, c);
    }
  }
  return out;
}

function route_(n: number, height: (i: number, j: number) => number, wet: (i: number, j: number) => boolean, a: [number, number], b: [number, number]): [number, number][] | null {
  const inside = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n;
  if (!inside(...a) || !inside(...b)) return null;
  const cost = new Float64Array(n * n).fill(Infinity), from = new Int32Array(n * n).fill(-1), done = new Uint8Array(n * n);
  const start = a[1] * n + a[0], goal = b[1] * n + b[0]; cost[start] = 0;
  const open = [start];
  while (open.length) {
    let bi = 0; for (let k = 1; k < open.length; k++) if (cost[open[k]!]! < cost[open[bi]!]!) bi = k;
    const cur = open.splice(bi, 1)[0]!; if (done[cur]) continue; done[cur] = 1; if (cur === goal) break;
    const ci = cur % n, cj = (cur - ci) / n;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const ni = ci + di, nj = cj + dj; if (!inside(ni, nj)) continue;
      const q = nj * n + ni; if (done[q]) continue;
      const c = cost[cur]! + 1 + Math.abs(height(ni, nj) - height(ci, cj)) * 0.2 + (wet(ni, nj) ? 25 : 0);
      if (c < cost[q]!) { cost[q] = c; from[q] = cur; open.push(q); }
    }
  }
  if (!done[goal]) return null;
  const path: [number, number][] = []; for (let c = goal; c !== -1; c = from[c]!) path.unshift([c % n, Math.floor(c / n)]);
  return path;
}
