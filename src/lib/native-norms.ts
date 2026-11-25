// A shared way for a norm to form from grievance, without a found deed (norm grid: scripts/norm-grid.ts). First kind: `hoard`, the custom that a holder with plenty
// gives to the starving, which forms where the hungry hold a grudge against holders (native-grievance hungerSlights). Two sanction paths, each its own switch, so the
// accounts that predict it can be compared (Durkheim: shared condemnation hardens into custom; Boehm: a coalition of the many levels a dominant holder):
//   DURK  complaints held by several of a place's people strengthen the custom, the more where cohesion is high;
//   BOEHM enough complainants (a coalition) against a holder who stands above them make him give, and the custom hardens.
// Once a custom stands, holders give what it asks as far as they heed it (cohesion and memory); what they wanted to keep builds as held-back desire for goods
// (native-desire `pent`), and the giving earns fame (ACCLAIM). Legitimacy (Habermas, read here as how far the bound kept it without being made to):
// gave / (gave + forced). Nothing is placed per world: the signal is the stores and grudges the run already has. Default off.
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Norm } from './native-deeds';
import { express } from './native-temperament';
import { grudgeOf } from './native-grievance';
import { standingOf } from './native-power';
import { held } from './native-desire';
import { ACCLAIM, acclaimTo } from './native-acclaim';
import { REPUTE, show, slack } from './native-repute';
import { HYPO, poolOf, stepHypo } from './native-hypo';

export const NORMS = { on: false, DURK: true, BOEHM: true, EVERY: 8, GAIN: 0.08, COALITION: 3, SHARE: 0.25, LEVEL: 0.3, GIVE: 0.3, NEEDY: 0.4, GRUDGE: 0.1, FAME: 0.05 };
export const NSTATS = { passes: 0, complaints: 0, durk: 0, boehm: 0, gifts: 0, giftSum: 0, forced: 0, held: 0 };
const c01 = (x: number) => Math.max(0, Math.min(1, x));

export function stepNorms(w: NativeCivilization, tick: number) {
  if (!NORMS.on || !w.mores || tick % NORMS.EVERY) return;
  try { stepNormsInner(w, tick); } finally { stepHypo(w, tick, NORMS.EVERY, NORMS.NEEDY, id => w.mores!.norms.find(n => n.siteId === id && n.kind === 'hoard')?.strength ?? 0); }
}
function stepNormsInner(w: NativeCivilization, tick: number) {
  const md = w.mores; if (!md) return;
  const alive = w.people.filter(p => p.diedAt === undefined && p.store !== undefined);
  const bySite = new Map<string, NativePerson[]>(); for (const p of alive) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const [siteId, here] of bySite) {
    if (here.length < 4) continue; NSTATS.passes++;
    const mean = here.reduce((t, p) => t + (p.store ?? 0), 0) / here.length;
    const holders = here.filter(p => (p.store ?? 0) > 1.5 * mean && (p.store ?? 0) > 1).sort((a, b) => (b.store ?? 0) - (a.store ?? 0));
    const needy = here.filter(p => (p.store ?? 0) < NORMS.NEEDY);
    let n = md.norms.find(x => x.siteId === siteId && x.kind === 'hoard');
    if (holders.length && needy.length) {
      const top = holders[0]!, complainers = needy.filter(q => holders.some(h => grudgeOf(q, h.id) > NORMS.GRUDGE));
      NSTATS.complaints += complainers.length;
      if (complainers.length) {
        const cohe = complainers.reduce((t, q) => t + express(w, q, 'cohesion'), 0) / complainers.length, share = complainers.length / here.length;
        let gain = 0;
        if (NORMS.DURK && complainers.length >= 2) { for (const q of complainers) show(w, q, REPUTE.VOICE, true); gain += NORMS.GAIN * share * (0.4 + cohe); NSTATS.durk++; }
        const mineStand = complainers.reduce((t, q) => t + standingOf(w, q), 0) / complainers.length;
        if (NORMS.BOEHM && complainers.length >= NORMS.COALITION && share >= NORMS.SHARE && standingOf(w, top) > mineStand) {
          // the coalition makes the dominant holder give, whatever he would have done
          const give = NORMS.LEVEL * Math.max(0, (top.store ?? 0) - mean), to = [...complainers].sort((a, b) => (a.store ?? 0) - (b.store ?? 0))[0]!;
          top.store = (top.store ?? 0) - give; to.store = (to.store ?? 0) + give; NSTATS.forced++; NSTATS.boehm++;
          gain += 2 * NORMS.GAIN * share;
          if (!n && gain > 0) n = make(md.norms, siteId, tick, top.id);
          if (n) n.legit = { gave: n.legit?.gave ?? 0, forced: (n.legit?.forced ?? 0) + 1 };
          held(top, 'goods', 0.05); NSTATS.held++;
        }
        if (gain > 0) { if (!n) n = make(md.norms, siteId, tick, complainers[0]!.id); n.strength = c01(n.strength + gain); n.times++; }
      }
    }
    // a standing custom: holders give as far as they heed it
    if (n && n.strength > 0.05) for (const h of holders) {
      const heed = (express(w, h, 'cohesion') + express(w, h, 'memory')) / 2, over = (h.store ?? 0) - mean, give = NORMS.GIVE * n.strength * heed * over, to = [...needy].sort((a, b) => (a.store ?? 0) - (b.store ?? 0))[0];
      held(h, 'goods', 0.05 * n.strength * (1 - heed)); NSTATS.held++;
      if (!to || give <= 0.01) { if (to && n.strength > 0.1) slack(h); continue; }
      h.store = (h.store ?? 0) - give; if (HYPO.on) { const pl = poolOf(w, siteId); pl.stock += give; pl.inflow += give; } else to.store = (to.store ?? 0) + give; NSTATS.gifts++; NSTATS.giftSum += give;
      n.legit = { gave: (n.legit?.gave ?? 0) + 1, forced: n.legit?.forced ?? 0 }; show(w, h, REPUTE.ACT * Math.min(2, give));
      if (ACCLAIM.on) acclaimTo(w, to, h, NORMS.FAME * give);
    }
  }
}
const make = (norms: Norm[], siteId: string, tick: number, by: string): Norm => { const n: Norm = { id: `norm:${siteId}:hoard`, siteId, kind: 'hoard', since: tick, by, strength: 0, times: 0, chain: [{ t: tick, e: 'origin', by: [by] }] }; norms.push(n); return n; };
export const legitimacy = (n: Norm) => n.legit && n.legit.gave + n.legit.forced > 0 ? n.legit.gave / (n.legit.gave + n.legit.forced) : null;
