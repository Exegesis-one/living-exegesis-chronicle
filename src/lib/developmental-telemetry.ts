// Telemetry for developmental basins. A basin = the Tier 0-2 prefix (body plan); effectors = Tiers 3-5.
import type { DevRun, DevLineage } from './developmental-routing';

const basinOf = (l: DevLineage) => l.path.slice(0, 3).join('|');
const tailOf = (l: DevLineage) => l.path.slice(2).join('|');
const entropy = (counts: number[]) => { const T = counts.reduce((a, b) => a + b, 0) || 1; return -counts.reduce((h, c) => c ? h + (c / T) * Math.log2(c / T) : h, 0); };

export function moduleTraffic(run: DevRun): Record<string, number> {
  const c: Record<string, number> = {}; let T = 0;
  for (const l of run.lineages) for (const m of l.path) { c[m] = (c[m] ?? 0) + 1; T++; }
  for (const k in c) c[k] = c[k]! / T; return c;
}
export function jsd(a: Record<string, number>, b: Record<string, number>): number {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]); let d = 0;
  const kl = (p: number, q: number) => (p ? p * Math.log2(p / q) : 0);
  for (const k of keys) { const p = a[k] ?? 0, q = b[k] ?? 0, m = (p + q) / 2; if (m) d += 0.5 * kl(p, m) + 0.5 * kl(q, m); }
  return d / 6; // six tiers each sum to 1; normalise to [0,1]
}

export function devTelemetry(run: DevRun) {
  const L = run.lineages; const byId = new Map(L.map(l => [l.id, l]));
  const final = L.filter(l => l.died === undefined);
  const counts = new Map<string, number>(); for (const l of final) counts.set(basinOf(l), (counts.get(basinOf(l)) ?? 0) + 1);
  const H = entropy([...counts.values()]); const Hmax = Math.log2(Math.max(2, final.length));
  let births = 0, escapes = 0;
  for (const l of L) if (l.parent) { births++; if (basinOf(l) !== basinOf(byId.get(l.parent)!)) escapes++; }
  // basin persistence: generations between first and last occupancy
  const span = new Map<string, [number, number]>();
  for (const l of L) { const b = basinOf(l), e = l.died ?? run.generations; const s = span.get(b); span.set(b, s ? [Math.min(s[0], l.born), Math.max(s[1], e)] : [l.born, e]); }
  const spans = [...span.values()].map(([a, b]) => b - a).sort((a, b) => b - a);
  const persistent = spans.filter(s => s >= run.generations / 2).length;
  // convergence: living lineages from different founders AND different growth/organization sharing support..manipulation
  const tails = new Map<string, Set<string>>();
  for (const l of final) { const k = tailOf(l); if (!tails.has(k)) tails.set(k, new Set()); tails.get(k)!.add(`${l.founder}/${l.path[0]}/${l.path[1]}`); }
  const convergent = [...tails.values()].filter(s => s.size > 1 && new Set([...s].map(x => x.split('/').slice(1).join('/'))).size > 1).length;
  const founders = new Set(final.map(l => l.founder)).size;
  const traffic = moduleTraffic(run);
  const tierTop: Record<string, [string, number]> = {};
  for (const [m, v] of Object.entries(traffic)) { const t = m.split(':')[0]!; const cur = tierTop[t]; if (!cur || cur[1] < v) tierTop[t] = [m, v]; }
  const maxTierShare = Math.max(...Object.values(tierTop).map(([, v]) => v * 6));
  return {
    lineages: L.length, living: final.length, surviving_clades: founders,
    basinCount: counts.size, basinEntropy: H, basinEntropyNorm: H / Hmax,
    escapeRate: births ? escapes / births : 0,
    basinsEverSeen: span.size, persistentBasins: persistent, medianBasinSpan: spans[Math.floor(spans.length / 2)] ?? 0,
    convergentAttractors: convergent,
    dominantPerTier: Object.fromEntries(Object.entries(tierTop).map(([t, [m, v]]) => [t, { module: m, share: +(v * 6).toFixed(3) }])),
    maxTierShare, extinctions: L.filter(l => l.died !== undefined).length,
  };
}
