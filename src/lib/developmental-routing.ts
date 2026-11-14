// Genome = routing policy (per-module logits) through the developmental DAG. Instrumentation only.
// Selection acts on the realised path; reproduction copies the policy with small logit noise.
// Entrenchment (posit, after Waddington 1942 canalization): a parent's realised modules gain logit in
// its offspring, so traffic wears the path. All rates are engine posits.
import type { PlanetaryAffordanceVector as PAV } from './planetary-affordance';
import { TIERS, moduleId, coherence, pavBias } from './developmental-modules';
import { rng } from './library';

export interface DevLineage { id: string; parent?: string | undefined; founder: string; born: number; died?: number | undefined; logits: Record<string, number>; path: string[]; fitness: number }
export interface DevRun { pav: PAV; lineages: DevLineage[]; generations: number }
export const DEV_RATES = { mutation: 0.35, entrenchment: 0.15, entrenchCap: 3, capacity: 60, founders: 12, crowding: 0 };

export function traverse(logits: Record<string, number>, pav: PAV, r: () => number): { path: string[]; fitness: number } {
  const path: string[] = []; let fitness = 0;
  for (let t = 0; t < TIERS.length; t++) {
    const cands = TIERS[t]!.options.map(o => moduleId(t, o));
    const score = cands.map(c => {
      let s = (logits[c] ?? 0) + pavBias(pav, c);
      for (const p of path) s += coherence(p, c);
      return s;
    });
    const mx = Math.max(...score.filter(Number.isFinite));
    const w = score.map(s => Number.isFinite(s) ? Math.exp(s - mx) : 0);
    let u = r() * w.reduce((a, b) => a + b, 0), k = 0;
    while (k < w.length - 1 && (u -= w[k]!) > 0) k++;
    while (w[k] === 0) k = (k + 1) % w.length;
    const c = cands[k]!; path.push(c);
    // fitness reads only physics + developmental coherence, never the genome's own preference
    fitness += pavBias(pav, c); for (const p of path.slice(0, -1)) fitness += coherence(p, c);
  }
  return { path, fitness };
}

export function runDevelopment(pav: PAV, seed: number, generations = 400, rates: Partial<typeof DEV_RATES> = {}): DevRun {
  const r = rng(seed); const R = { ...DEV_RATES, ...rates }; const all: DevLineage[] = []; let alive: DevLineage[] = []; let n = 0;
  const birth = (logits: Record<string, number>, gen: number, parent?: DevLineage) => {
    const { path, fitness } = traverse(logits, pav, r);
    const L: DevLineage = { id: `d${n++}`, parent: parent?.id, founder: parent?.founder ?? `f${n}`, born: gen, logits, path, fitness };
    all.push(L); alive.push(L); return L;
  };
  for (let i = 0; i < R.founders; i++) {
    const lg: Record<string, number> = {};
    TIERS.forEach((t, ti) => t.options.forEach(o => { lg[moduleId(ti, o)] = (r() - 0.5) * 2; }));
    birth(lg, 0);
  }
  for (let g = 1; g <= generations; g++) {
    // reproduction weighted by fitness; death when over capacity (lowest fitness, with noise)
    // limiting similarity (MacArthur & Levins 1967): crowding in one body-plan basin lowers effective
    // fitness, so a basin is held by traffic but cannot absorb everything. Off when crowding = 0.
    const occ = new Map<string, number>(); const bk = (l: DevLineage) => l.path.slice(0, 3).join('|');
    for (const l of alive) occ.set(bk(l), (occ.get(bk(l)) ?? 0) + 1);
    const eff = (l: DevLineage) => l.fitness - R.crowding * Math.log1p(occ.get(bk(l))!);
    const parents = [...alive];
    for (const p of parents) {
      const odds = 0.25 + 0.08 * eff(p);
      if (r() < odds) {
        const lg: Record<string, number> = {};
        for (const k in p.logits) lg[k] = p.logits[k]! + (r() - 0.5) * 2 * R.mutation;
        for (const m of p.path) lg[m] = Math.min(R.entrenchCap, (lg[m] ?? 0) + R.entrenchment);
        birth(lg, g, p);
      }
    }
    if (alive.length > R.capacity) {
      const ranked = alive.map(l => ({ l, k: eff(l) + (r() - 0.5) * 3 })).sort((a, b) => b.k - a.k);
      ranked.slice(R.capacity).forEach(x => { x.l.died = g; });
      alive = ranked.slice(0, R.capacity).map(x => x.l);
    }
    // background extinction keeps turnover
    alive = alive.filter(l => { if (g - l.born > 3 && r() < 0.08) { l.died = g; return false; } return true; });
  }
  return { pav, lineages: all, generations };
}
