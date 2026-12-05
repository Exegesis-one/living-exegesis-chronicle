// Food web (default off, `WEB.on`): a seeded web of species whose yearly abundances lead and follow one another through chained, lagged and conditional links, so that signs have real causes underneath.
// Nothing here says which sign means what: a person learns it from the years (Rescorla-Wagner in native-expect.ts, same as the regime layer). Shallow readers get "A, then B"; deeper readers get "A drives B only when C is high".
// Shape (node count, chain depth, how many links are conditional, how noisy the signs are) comes from a tree-of-life profile (docs/tree-of-life-findings.md) or from defaults; the dynamics are this engine's posits.
// Pure and deterministic from (seed, params): no world state is touched until a layer reads `webYear`.
import { hash } from './library';

export interface WebParams { nodes: number; depth: number; conditional: number; hazard: number; obsNoise: number; noise: number; }
export const WEB = { on: false, P: { nodes: 9, depth: 3, conditional: 0.35, hazard: 0.3, obsNoise: 0.35, noise: 0.5 } as WebParams };
export interface Edge { from: number; to: number; lag: number; w: number; gate?: { node: number; above: boolean; thr: number } }
export interface Web { n: number; level: number[]; edges: Edge[]; food: number[]; hazard: number[]; root: number; period: number; phase: number }

const u = (seed: number, ...k: (string | number)[]) => (hash(`${seed}:web:${k.join(':')}`) % 100000) / 100000;
const gauss = (seed: number, ...k: (string | number)[]) => (u(seed, ...k, 'a') + u(seed, ...k, 'b') + u(seed, ...k, 'c') - 1.5) * 2;

/** The web a world has: levels 0..depth (0 = the weather-driven base), each species fed by one or two from the level below with a lag of 1-3 years, some links gated by a third species. */
export function buildWeb(seed: number, P: WebParams = WEB.P): Web {
  const n = Math.max(4, Math.round(P.nodes)), depth = Math.max(1, Math.round(P.depth)), level: number[] = [];
  for (let i = 0; i < n; i++) level.push(i === 0 ? 0 : 1 + Math.min(depth - 1, Math.floor(u(seed, 'lv', i) * depth)));
  for (let l = 1; l <= depth; l++) if (!level.includes(l)) level[1 + (l % (n - 1))] = l; // every level is occupied, so the chain has its full depth
  const edges: Edge[] = [];
  for (let j = 1; j < n; j++) {
    const below = level.map((l, i) => (l === level[j]! - 1 ? i : -1)).filter(i => i >= 0); if (!below.length) continue;
    const k = 1 + (u(seed, 'k', j) < 0.4 ? 1 : 0);
    for (let m = 0; m < k; m++) {
      const from = below[Math.floor(u(seed, 'f', j, m) * below.length)]!, lag = 1 + Math.floor(u(seed, 'lag', j, m) * 3), sign = level[j]! > 1 && u(seed, 'sg', j, m) < 0.3 ? -1 : 1;
      const e: Edge = { from, to: j, lag, w: sign * (0.5 + 0.4 * u(seed, 'w', j, m)) };
      if (u(seed, 'gate', j, m) < P.conditional) { const g = Math.floor(u(seed, 'gn', j, m) * n); if (g !== j && g !== from) e.gate = { node: g, above: u(seed, 'ga', j, m) < 0.5, thr: (u(seed, 'gt', j, m) - 0.5) * 0.8 }; }
      edges.push(e);
    }
  }
  const food = level.map((l, i) => (l === 1 ? i : -1)).filter(i => i >= 0), top = level.map((l, i) => (l === depth ? i : -1)).filter(i => i >= 0);
  const hazard = top.filter((_, i) => u(seed, 'hz', i) < 0.5 + P.hazard); if (!hazard.length && top.length) hazard.push(top[0]!);
  return { n, level, edges, food, hazard, root: 0, period: 4 + Math.floor(u(seed, 'per') * 4), phase: u(seed, 'ph') * 6.283 };
}

/** Standardised abundance of every species for `years` years. Deterministic. */
export function runWeb(seed: number, web: Web, years: number, P: WebParams = WEB.P): number[][] {
  const x: number[][] = [];
  for (let t = 0; t < years; t++) {
    const row: number[] = new Array(web.n).fill(0);
    row[0] = Math.cos(6.283 * t / web.period + web.phase) * 0.9 + P.noise * 0.5 * gauss(seed, 'w0', t);
    for (let j = 1; j < web.n; j++) {
      let v = 0.35 * (x[t - 1]?.[j] ?? 0) + P.noise * 0.6 * gauss(seed, 'nz', j, t);
      for (const e of web.edges) { if (e.to !== j) continue; const src = x[t - e.lag]; if (!src) continue; if (e.gate) { const gv = x[t - e.lag]?.[e.gate.node] ?? 0; if (e.gate.above ? gv < e.gate.thr : gv > e.gate.thr) continue; } v += e.w * src[e.from]!; }
      row[j] = v;
    }
    x.push(row);
  }
  return x;
}

/** What a watcher sees early in a year: every species' state, blurred. */
export const observe = (seed: number, x: number[][], t: number, P: WebParams = WEB.P): number[] => x[t]!.map((v, i) => v + P.obsNoise * gauss(seed, 'ob', i, t));
/** How the year goes for people: food (mean of the base-fed species) and hazard (mean of the top species that prey or infect). */
export const outcome = (web: Web, row: number[]) => ({ food: web.food.reduce((a, i) => a + row[i]!, 0) / Math.max(1, web.food.length), hazard: web.hazard.reduce((a, i) => a + row[i]!, 0) / Math.max(1, web.hazard.length) });
