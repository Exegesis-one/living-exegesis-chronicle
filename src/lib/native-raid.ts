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
import type { Deed } from './native-deeds';
import { desiresOf } from './native-desire';
import { driveOf, ACCLAIM, addFame } from './native-acclaim';
import { grudgeOf, slight } from './native-grievance';
import { hash } from './library';
import { caution } from './native-dread';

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

// ---- The raid itself (default off, `RAID.on`). A site's people may take from a neighbour's stores when the odds and the want agree; what holds them back is what
// it costs, not a rule assigned to a kind of people: the neighbour's force against theirs (retaliation), and the bonds that already run between the two places
// (mates and kin who would be on both sides). A raid leaves a grudge across the border, and a neighbour with enough grudge against a place raids it back whatever the
// gap in stores, so a feud can sustain itself. Raiders are paid in goods and acclaim, and the people of their own place do not condemn it (the custom is local).
export const RAID = { on: false, EVERY: 16, P: 0.03, TAKE: 0.15, SEEK: 0.3, HURT: 0.15, RET: 0.8, TIE: 2, REV: 0.6, FAME: 0.3, GRUDGE: 0.4, HOLD: 0.3 };
export const RSTATS = { passes: 0, raids: 0, revenge: 0, taken: 0, hurt: 0, byPair: {} as Record<string, number> };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
export function stepRaid(w: NativeCivilization, tick: number) {
  if (!RAID.on || !w.mores || tick % RAID.EVERY) return;
  const looks = looksOf(w), alive = w.people.filter(p => p.diedAt === undefined && p.store !== undefined);
  const by = new Map<string, NativePerson[]>(); for (const p of alive) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  const S = [...by.entries()].filter(([, ps]) => ps.length >= RAIDC.MINADULT).map(([id, ps]) => ({ id, ps, store: mean(ps.map(p => p.store ?? 0)), force: ps.length * mean(ps.map(p => p.health ?? 1)) * (0.5 + mean(ps.map(p => looks.get(p.id)?.stature ?? 0.5))) }));
  RSTATS.passes++;
  const bondsAcross = (a: string, b: string) => { const sx = new Map(w.people.map(p => [p.id, p.siteId] as const)); return (w.bonds ?? []).filter(x => !x.endedAt && ((sx.get(x.a) === a && sx.get(x.b) === b) || (sx.get(x.a) === b && sx.get(x.b) === a))).length; };
  for (const A of S) {
    // who would go: the person whose want for goods (and held-back drive) runs highest
    const lead = A.ps.map(p => ({ p, want: (desiresOf(w, p, A.ps, A.ps).goods ?? 0) + driveOf(p) })).sort((x, y) => y.want - x.want)[0]!;
    let best: { B: typeof S[number]; score: number; rev: boolean } | undefined;
    for (const B of S) {
      if (B.id === A.id || !trip(w, A.id, B.id).reachable) continue;
      const gap = B.store / Math.max(0.05, A.store), ratio = B.force / Math.max(0.1, A.force);
      const grudge = B.ps.filter(q => A.ps.some(r => grudgeOf(q, r.id) > 0.1)).length / B.ps.length, rev = grudge > RAID.SEEK;
      const payoff = Math.min(2, Math.max(0, gap - 1)) + (rev ? grudge * RAID.REV * 3 : 0), cost = RAID.RET * ratio + RAID.TIE * bondsAcross(A.id, B.id) / Math.max(1, A.ps.length);
      const score = payoff - cost; if (!best || score > best.score) best = { B, score, rev: rev && gap <= 1 };
    }
    if (!best || best.score <= 0) continue;
    const p = c01(RAID.P * caution(lead.p) * c01(lead.want + RAID.HOLD) * c01(best.score));
    if ((hash(`${w.descent.seed}:raid:${tick}:${A.id}`) % 1000) / 1000 >= p) continue;
    const B = best.B, take = Math.min(RAID.TAKE * B.store * B.ps.length, B.ps.reduce((t, q) => t + (q.store ?? 0), 0)), ratio = B.force / Math.max(0.1, A.force);
    for (const q of B.ps) q.store = Math.max(0, (q.store ?? 0) - take / B.ps.length);
    lead.p.store = (lead.p.store ?? 0) + take * 0.5; for (const r of A.ps) if (r !== lead.p) r.store = (r.store ?? 0) + take * 0.5 / Math.max(1, A.ps.length - 1);
    const hurt = RAID.HURT * Math.min(2, ratio); lead.p.health = Math.max(0, (lead.p.health ?? 1) - hurt); RSTATS.hurt += hurt;
    const deed: Deed = { id: `deed:raid:${lead.p.id}:${tick}`, tick, siteId: B.id, actor: lead.p.id, kind: 'raid', victims: B.ps.map(q => q.id).slice(0, 6), found: true, foundAt: tick, response: 'shun' as never };
    w.mores.deeds.push(deed); for (const q of B.ps) slight(w, q, lead.p.id, RAID.GRUDGE, deed.id);
    if (ACCLAIM.on) addFame(w, lead.p, RAID.FAME * Math.min(1, take));
    RSTATS.raids++; if (best.rev) RSTATS.revenge++; RSTATS.taken += take; const k = `${A.id}>${B.id}`; RSTATS.byPair[k] = (RSTATS.byPair[k] ?? 0) + 1;
  }
}
