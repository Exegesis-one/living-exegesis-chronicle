// Read-only: the shape of power over time, from a point to a sheet (norm grid; scripts sample it every 2048 ticks). Changes nothing in the engine.
//   point    standing held by the top person / top three, and its spread (Gini): how much of the place's weight sits in one hand
//   sheet    norms per person, mean strength of the customs, mean guilt, mean repute (how far restraint and watching are everyone's)
//   profit   the share of stores held by those who keep or settle things for others (stewards today), and by tally holders; the arbiter and keeper
//            roles are not built yet, so those shares are proxies
//   holder   the top person's standing against the next, over time: does the holder's lead fall as keepers' shares rise?
import type { NativeCivilization } from './native-civilization';
import { standingOf } from './native-power';
import { reputeOf, REPUTE } from './native-repute';

const gini = (xs: number[]) => { const a = [...xs].sort((x, y) => x - y), n = a.length, s = a.reduce((t, x) => t + x, 0); if (n < 2 || s <= 0) return 0; let c = 0; a.forEach((x, i) => (c += (i + 1) * x)); return (2 * c) / (n * s) - (n + 1) / n; };
export function shapeNow(w: NativeCivilization) {
  const P = w.people.filter(p => p.diedAt === undefined), n = P.length || 1;
  const st = P.map(p => Math.max(0, standingOf(w, p))), tot = st.reduce((t, x) => t + x, 0) || 1, sorted = [...st].sort((a, b) => b - a);
  const norms = w.mores?.norms ?? [], stores = P.map(p => p.store ?? 0), storeTot = stores.reduce((t, x) => t + x, 0) || 1;
  const keepers = P.filter(p => (p.stewed ?? 0) > 0), tally = new Set(Object.keys(w.counting?.tally?.holders ?? {}));
  return {
    t: w.ticks, n: P.length,
    top1: +(sorted[0]! / tot).toFixed(3), top3: +(sorted.slice(0, 3).reduce((a, b) => a + b, 0) / tot).toFixed(3), giniStanding: +gini(st).toFixed(3), lead: +(sorted.length > 1 ? sorted[0]! / Math.max(0.01, sorted[1]!) : 1).toFixed(2),
    normsPerPerson: +(norms.length / n).toFixed(3), meanStrength: +(norms.length ? norms.reduce((t, x) => t + x.strength, 0) / norms.length : 0).toFixed(3), meanGuilt: +(P.reduce((t, p) => t + (p.guilt ?? 0), 0) / n).toFixed(3), meanRepute: +(REPUTE.on ? P.reduce((t, p) => t + reputeOf(w, p), 0) / n : 0).toFixed(3),
    giniStore: +gini(stores).toFixed(3), keeperStoreShare: +(keepers.reduce((t, p) => t + (p.store ?? 0), 0) / storeTot).toFixed(3), keepers: keepers.length, tallyStoreShare: +(P.filter(p => tally.has(p.id)).reduce((t, p) => t + (p.store ?? 0), 0) / storeTot).toFixed(3),
  };
}
