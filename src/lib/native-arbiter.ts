// The arbiter: a third person asked to settle a grudge between two at their place (norm grid; default off, `ARBITER.on`; scholarship: Weber, Michels, Olson).
// Where the aggrieved would otherwise have it out themselves (native-grievance `confront`), the most trusted person at the place (repute x standing, plus
// the precedent of a parent who judged before them: kin trust a line) is asked to settle. They find for the aggrieved where a found deed bears it out
// (evidence). Where none does, most often nothing is found and both ease; otherwise the richer party carries it, because fees are paid in goods
// (favour). The loser makes good (compensation) and pays the arbiter a fee. A ruling that was favour breeds a grudge against the arbiter in the loser.
// So the role pays (fees), can be passed on by kin (precedent), and loses the trust of those it wrongs. Nobody is made an arbiter: the role is whoever is asked.
import { ringOnce } from './native-greed';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { grudgeOf, slight } from './native-grievance';
import { standingOf } from './native-power';
import { reputeOf, show, REPUTE } from './native-repute';
import { hash } from './library';

export const ARBITER = { on: false, EVERY: 16, G: 0.15, FEE: 0.2, COMP: 0.3, KIN: 0.5, EASE: 0.3, FAIR: 0.6, WINDOW: 4096, EVIDENCE: 8192 };
export const ASTATS = { cases: 0, evidence: 0, nofault: 0, favour: 0, fees: 0, comp: 0, resent: 0, byArbiter: {} as Record<string, number> };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const kinPrecedent = (w: NativeCivilization, p: NativePerson) => c01(Math.max(0, ...(p.parentIds ?? []).map(id => (w.people.find(q => q.id === id)?.judged ?? 0) / 5)));
export const trust = (w: NativeCivilization, p: NativePerson) => reputeOf(w, p) * (0.5 + standingOf(w, p)) + ARBITER.KIN * kinPrecedent(w, p);

export function stepArbiter(w: NativeCivilization, tick: number) {
  if (!ARBITER.on || !w.mores || tick % ARBITER.EVERY) return;
  const by = new Map<string, NativePerson[]>(); for (const p of w.people) if (p.diedAt === undefined && p.store !== undefined) (by.get(p.siteId) ?? by.set(p.siteId, []).get(p.siteId)!).push(p);
  for (const [siteId, here] of by) {
    if (here.length < 5) continue;
    let best: { q: NativePerson; r: NativePerson; g: number } | undefined;
    for (const q of here) for (const [id, g] of Object.entries(q.grudge ?? {})) { if (g < ARBITER.G || (best && g <= best.g)) continue; const r = here.find(x => x.id === id); if (r) best = { q, r, g }; }
    if (!best) continue;
    const { q, r } = best, a = here.filter(x => x.id !== q.id && x.id !== r.id).sort((x, y) => trust(w, y) - trust(w, x))[0]; if (!a) continue;
    ASTATS.cases++; ASTATS.byArbiter[a.id] = (ASTATS.byArbiter[a.id] ?? 0) + 1; a.judged = (a.judged ?? 0) + 1; a.judgedAt = tick;
    const proven = w.mores.deeds.some(d => d.actor === r.id && d.found && d.victims.includes(q.id) && tick - d.tick < ARBITER.EVIDENCE);
    let win = q, lose = r, fair = true;
    if (proven) ASTATS.evidence++;
    else if ((hash(`${w.descent.seed}:arb:${tick}:${a.id}`) % 1000) / 1000 < ARBITER.FAIR) { ASTATS.nofault++; q.grudge = { ...q.grudge, [r.id]: grudgeOf(q, r.id) * (1 - ARBITER.EASE / 2) }; const fee = ARBITER.FEE * 0.5 * (q.store ?? 0); q.store = (q.store ?? 0) - fee; a.store = (a.store ?? 0) + fee; a.fees = (a.fees ?? 0) + fee; ASTATS.fees += fee; show(w, a, REPUTE.ACT); continue; }
    else { ASTATS.favour++; fair = false; if ((q.store ?? 0) < (r.store ?? 0)) { win = r; lose = q; } }
    const comp = ARBITER.COMP * (lose.store ?? 0), fee = ARBITER.FEE * (lose.store ?? 0);
    lose.store = (lose.store ?? 0) - comp - fee; win.store = (win.store ?? 0) + comp; a.store = (a.store ?? 0) + fee; a.fees = (a.fees ?? 0) + fee; ASTATS.fees += fee; ASTATS.comp += comp;
    q.grudge = { ...q.grudge, [r.id]: grudgeOf(q, r.id) * ARBITER.EASE }; show(w, a, REPUTE.ACT);
    ringOnce(a, tick, 'judge', lose.id); ringOnce(lose, tick, 'judged', a.id);
    if (!fair) { slight(w, lose, a.id, 0.15, `arbiter:${tick}`); ASTATS.resent++; }
  }
}
