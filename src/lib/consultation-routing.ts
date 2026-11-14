import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';

/** Tony's experimental weights, not calibrated anthropology. Exploration is a uniform 15% mixture. */
export const ROUTING_WEIGHTS = { trust: 0.5, competence: 0.3, kinship: 0.2 } as const;
export const EXPLORATION_SHARE = 0.15;
interface PairEvidence { contacts: number; coordinated: number; demonstrations: number; productive: number }
/** Private direct-contact index. No global competence, inherited omniscience or ideology. */
export class ConsultationIndex {
  private pairs = new Map<string, PairEvidence>();
  constructor(episodes: NativeReceipt[]) { for (const e of episodes) this.observe(e); }
  observe(e: NativeReceipt) {
    for (const [observer, candidate] of [[e.actor, e.listener], [e.listener, e.actor]]) {
      const key = `${observer}>${candidate}`, x = this.pairs.get(key) ?? { contacts: 0, coordinated: 0, demonstrations: 0, productive: 0 };
      // A matching play-form is not evidence of productive material competence or coordinated work.
      if (e.response !== 'repeat') { x.contacts++; if (e.success) x.coordinated++;
        if (candidate === e.actor) { x.demonstrations++; if (e.outcome > 0) x.productive++; } }
      this.pairs.set(key, x);
    }
  }
  features(w: NativeCivilization, actor: NativePerson, candidate: NativePerson) {
    const x = this.pairs.get(`${actor.id}>${candidate.id}`);
    const kinship = actor.parentIds?.includes(candidate.id) || candidate.parentIds?.includes(actor.id)
      || actor.parentIds?.some(id => candidate.parentIds?.includes(id))
      || w.bonds?.some(b => b.endedAt === undefined && ((b.a === actor.id && b.b === candidate.id) || (b.b === actor.id && b.a === candidate.id))) ? 1 : 0;
    const trust = x?.contacts ? x.coordinated / x.contacts : 0;
    const competence = x?.demonstrations ? x.productive / x.demonstrations : 0;
    return { trust, competence, kinship, attractiveness: ROUTING_WEIGHTS.trust * trust + ROUTING_WEIGHTS.competence * competence + ROUTING_WEIGHTS.kinship * kinship };
  }
  choose(w: NativeCivilization, actor: NativePerson, candidates: NativePerson[], draw: number) {
    if (!candidates.length) return undefined;
    const features = candidates.map(p => this.features(w, actor, p)), total = features.reduce((s, f) => s + f.attractiveness, 0);
    const uniform = draw < EXPLORATION_SHARE || total === 0;
    const u = total === 0 ? draw : uniform ? draw / EXPLORATION_SHARE : (draw - EXPLORATION_SHARE) / (1 - EXPLORATION_SHARE);
    let selected = candidates.length - 1;
    if (uniform) selected = Math.min(candidates.length - 1, Math.floor(u * candidates.length));
    else { let cumulative = 0; for (let i = 0; i < candidates.length; i++) { cumulative += (features[i]?.attractiveness ?? 0) / total; if (u < cumulative) { selected = i; break; } } }
    const person = candidates[selected], f = features[selected];
    return person && f ? { person, evidence: { ...f, exploration: uniform } } : undefined;
  }
}