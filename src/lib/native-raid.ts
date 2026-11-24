// Read-only: where would taking from a neighbour pay at all? (norm grid: raid / bound). Changes nothing in the engine.
// For every ordered pair of sites (A the takers, B the taken from) that the people's bodies can walk between (native-travel), it reads
//   gap    = B's mean store / A's mean store (how much more B has per head)
//   force  = A's adults x health x stature against B's (can A overcome B)
//   marks  = how far the two sites' people differ in heritable look (pigment, coat, curl, tone), 0..1 (is B easy to mark as other)
//   labour = B's adults (a captive is worth keeping only where there are hands to take and work to put them to)
// A pair is a raid that pays where reachable, gap > GAP, force > FORCE; a capture that pays where it also has >= 4 adults in B and marks above the world's median.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { trip } from './native-travel';
import { looksOf, type Look } from './native-appearance';

export const RAIDC = { GAP: 1.5, FORCE: 1, MINADULT: 3, DETOUR: 3 };
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export function raidReport(w: NativeCivilization) {
  const looks = looksOf(w), alive = w.people.filter(p => p.diedAt === undefined && p.store !== undefined);
  const by = new Map<string, NativePerson[]>(); for (const p of alive) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  const sites = [...by.entries()].filter(([, ps]) => ps.length >= RAIDC.MINADULT).map(([id, ps]) => {
    const ls = ps.map(p => looks.get(p.id)).filter((l): l is Look => !!l), m = (k: keyof Look) => mean(ls.map(l => l[k]));
    return { id, n: ps.length, store: mean(ps.map(p => p.store ?? 0)), force: ps.length * mean(ps.map(p => p.health ?? 1)) * (0.5 + m('stature')), look: [m('pigment'), m('coat'), m('curl'), m('tone')] };
  });
  const dist = (a: number[], b: number[]) => Math.min(1, Math.sqrt(a.reduce((t, x, i) => t + (x - b[i]!) ** 2, 0)) / 1);
  const pairs: { a: string; b: string; gap: number; force: number; marks: number; detour: number; nB: number }[] = [];
  let reachable = 0, all = 0;
  for (const A of sites) for (const B of sites) { if (A.id === B.id) continue; all++; const t = trip(w, A.id, B.id); if (!t.reachable) continue; reachable++; pairs.push({ a: A.id, b: B.id, gap: B.store / Math.max(0.05, A.store), force: A.force / Math.max(0.1, B.force), marks: dist(A.look, B.look), detour: t.detour, nB: B.n }); }
  const medMarks = pairs.length ? [...pairs].sort((x, y) => x.marks - y.marks)[Math.floor(pairs.length / 2)]!.marks : 0;
  const raid = pairs.filter(p => p.gap > RAIDC.GAP && p.force > RAIDC.FORCE && p.detour <= RAIDC.DETOUR), capture = raid.filter(p => p.nB >= 4 && p.marks > medMarks);
  return { sites: sites.length, pairs: all, reachable, raidPays: raid.length, capturePays: capture.length, medianMarks: +medMarks.toFixed(2), meanGap: +mean(pairs.map(p => p.gap)).toFixed(2), meanForce: +mean(pairs.map(p => p.force)).toFixed(2), meanMarks: +mean(pairs.map(p => p.marks)).toFixed(2), examples: raid.slice(0, 3).map(p => ({ ...p, gap: +p.gap.toFixed(2), force: +p.force.toFixed(2), marks: +p.marks.toFixed(2), detour: +p.detour.toFixed(2) })) };
}
