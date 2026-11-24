// Read-only: the shape of power over time, from a point to a sheet (norm grid; scripts sample it every 2048 ticks). Changes nothing in the engine.
//   point    standing held by the top person / top three, and its spread (Gini): how much of the place's weight sits in one hand
//   sheet    norms per person, mean strength of the customs, mean guilt, mean repute (how far restraint and watching are everyone's)
//   profit   the share of stores held by those who keep or settle things for others (stewards today), and by tally holders; the arbiter and keeper
//            roles are not built yet, so those shares are proxies
//   holder   the top person's standing against the next, over time: does the holder's lead fall as keepers' shares rise?
import type { NativeCivilization } from './native-civilization';
import { standingOf } from './native-power';
import { reputeOf, REPUTE } from './native-repute';
import { ARBITER } from './native-arbiter';

const gini = (xs: number[]) => { const a = [...xs].sort((x, y) => x - y), n = a.length, s = a.reduce((t, x) => t + x, 0); if (n < 2 || s <= 0) return 0; let c = 0; a.forEach((x, i) => (c += (i + 1) * x)); return (2 * c) / (n * s) - (n + 1) / n; };
export function shapeNow(w: NativeCivilization) {
  const P = w.people.filter(p => p.diedAt === undefined), n = P.length || 1;
  const st = P.map(p => Math.max(0, standingOf(w, p))), tot = st.reduce((t, x) => t + x, 0) || 1, sorted = [...st].sort((a, b) => b - a);
  const norms = w.mores?.norms ?? [], stores = P.map(p => p.store ?? 0), storeTot = stores.reduce((t, x) => t + x, 0) || 1;
  const keepers = P.filter(p => (p.stewed ?? 0) > 0), tally = new Set(Object.keys(w.counting?.tally?.holders ?? {}));
  const arb = P.filter(p => (p.judgedAt ?? -1e9) > w.ticks - ARBITER.WINDOW), lineage = arb.filter(p => (p.parentIds ?? []).some(id => (w.people.find(q => q.id === id)?.judged ?? 0) > 0)), topSt = [...P].sort((a, b) => standingOf(w, b) - standingOf(w, a))[0];
  return {
    t: w.ticks, n: P.length, arbiters: arb.length, arbiterStoreShare: +(arb.reduce((t, p) => t + (p.store ?? 0), 0) / storeTot).toFixed(3), arbiterLineage: arb.length ? +(lineage.length / arb.length).toFixed(2) : 0, feesPerArbiter: +(arb.length ? arb.reduce((t, p) => t + (p.fees ?? 0), 0) / arb.length : 0).toFixed(2), arbiterResentment: +(P.length ? P.reduce((t, p) => t + arb.reduce((s2, a2) => s2 + Math.max(0, p.grudge?.[a2.id] ?? 0), 0), 0) / P.length : 0).toFixed(3), topIsArbiter: topSt ? arb.some(a2 => a2.id === topSt.id) : false,
    top1: +(sorted[0]! / tot).toFixed(3), top3: +(sorted.slice(0, 3).reduce((a, b) => a + b, 0) / tot).toFixed(3), giniStanding: +gini(st).toFixed(3), lead: +(sorted.length > 1 ? sorted[0]! / Math.max(0.01, sorted[1]!) : 1).toFixed(2),
    normsPerPerson: +(norms.length / n).toFixed(3), meanStrength: +(norms.length ? norms.reduce((t, x) => t + x.strength, 0) / norms.length : 0).toFixed(3), meanGuilt: +(P.reduce((t, p) => t + (p.guilt ?? 0), 0) / n).toFixed(3), meanRepute: +(REPUTE.on ? P.reduce((t, p) => t + reputeOf(w, p), 0) / n : 0).toFixed(3),
    giniStore: +gini(stores).toFixed(3), keeperStoreShare: +(keepers.reduce((t, p) => t + (p.store ?? 0), 0) / storeTot).toFixed(3), keepers: keepers.length, tallyStoreShare: +(P.filter(p => tally.has(p.id)).reduce((t, p) => t + (p.store ?? 0), 0) / storeTot).toFixed(3),
  };
}
