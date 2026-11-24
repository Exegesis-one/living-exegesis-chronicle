// Hypocrisy as a secret advantage (norm grid; default off, `HYPO.on`). Where a custom stands, what those with plenty give goes into the place's common pool
// instead of straight to the hungry, and the person the place trusts most (repute x standing; native-repute.ts) keeps it and hands it out. A steward whose own
// wants run past what the custom holds against them keeps back a part: the skim is a hidden deed (kind `skim`) that only a shortfall shows, found by the same keen
// watchers who find anything (native-deeds). Paid: private wealth for the steward. Cost when found: belief lost with those who saw, fame cut, the stewardship gone,
// and the grudge of those who went without. Accounts: the principal-agent problem (Jensen and Meckling), Ostrom's monitoring and sanctions; the trust that gives
// the opening is the trust the cheat then spends.
import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Deed, Pool } from './native-deeds';
import { express } from './native-temperament';
import { desiresOf } from './native-desire';
import { standingOf } from './native-power';
import { reputeOf } from './native-repute';
import { noteClaim } from './native-claims';

export const HYPO = { on: false, SKIM: 0.5, WANT: 0.3, SEEN: 0.7, FALL: 0.3, GRUDGE: 3, FIND: 1 };
export const HSTATS = { passes: 0, stewards: 0, skims: 0, taken: 0, given: 0, exposed: 0, sacked: 0 };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
export const poolOf = (w: NativeCivilization, siteId: string): Pool => { const m = w.mores!; return ((m.pools ??= {})[siteId] ??= { stock: 0, inflow: 0, given: 0, taken: 0, sacked: [] }); };

export function stepHypo(w: NativeCivilization, tick: number, every: number, needy0: number, hoardStrength: (siteId: string) => number) {
  if (!HYPO.on || !w.mores?.pools || tick % every) return;
  const md = w.mores;
  for (const [siteId, pool] of Object.entries(md.pools!)) {
    const here = w.people.filter(p => p.diedAt === undefined && p.siteId === siteId && p.store !== undefined); if (here.length < 4) continue; HSTATS.passes++;
    let st = pool.steward ? here.find(p => p.id === pool.steward) : undefined;
    if (!st) { const pick = here.filter(p => !pool.sacked.includes(p.id)).sort((a, b) => reputeOf(w, b) * (0.5 + standingOf(w, b)) - reputeOf(w, a) * (0.5 + standingOf(w, a)))[0]; if (!pick) continue; pool.steward = pick.id; pool.since = tick; st = pick; HSTATS.stewards++; pick.stewed = (pick.stewed ?? 0) + 1; }
    st.tenure = (st.tenure ?? 0) + every;
    const needy = here.filter(p => p.id !== st!.id && (p.store ?? 0) < needy0); if (!needy.length || pool.stock < 0.05) continue;
    const want = desiresOf(w, st, here, here).goods ?? 0, heed = (express(w, st, 'cohesion') + express(w, st, 'memory')) / 2, hold = hoardStrength(siteId) * (0.4 + 0.6 * heed) + 0.5 * (st.guilt ?? 0);
    const others = here.filter(p => p.id !== st!.id), keen = others.reduce((t, p) => t + (express(w, p, 'sensing') + express(w, p, 'memory')) / 2, 0) / Math.max(1, others.length);
    const frac = Math.min(0.9, HYPO.SKIM * c01(want + HYPO.WANT - hold) * (1 - HYPO.SEEN * keen)), pay = pool.stock, taken = pay * frac, share = (pay - taken) / needy.length;
    pool.stock = 0; pool.given += pay - taken; HSTATS.given += pay - taken; for (const q of needy) q.store = (q.store ?? 0) + share;
    if (taken > 0.01) {
      st.store = (st.store ?? 0) + taken; st.skimmed = (st.skimmed ?? 0) + taken; pool.taken += taken; HSTATS.taken += taken;
      let d = md.deeds.find(x => x.kind === 'skim' && x.actor === st!.id && x.siteId === siteId && !x.found);
      if (!d) { d = { id: `deed:skim:${st.id}:${tick}`, tick, siteId, actor: st.id, kind: 'skim', victims: needy.map(q => q.id).slice(0, 6), found: false, hidden: true, size: 0 } as Deed; md.deeds.push(d); HSTATS.skims++; }
      d.size = (d.size ?? 0) + taken;
    }
  }
}
/** A skimming steward found out: those who saw stop believing them, fame is cut, the stewardship goes. */
export function exposed(w: NativeCivilization, actor: NativePerson, d: Deed, watchers: NativePerson[]) {
  if (!HYPO.on) return; HSTATS.exposed++;
  noteClaim(w, watchers, actor.id, false, HYPO.GRUDGE); if (actor.fame) actor.fame *= HYPO.FALL;
  const pool = w.mores?.pools?.[d.siteId]; if (pool && pool.steward === actor.id) { pool.steward = undefined; pool.sacked.push(actor.id); HSTATS.sacked++; }
}
