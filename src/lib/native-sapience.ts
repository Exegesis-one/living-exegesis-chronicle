// Adapter between the agent layer (people, events, native-power/psyche) and Lovable's population-level sapience contract (civilization-affordance.ts).
// It reads a site's living people into the five-part SapienceVector so the frozen basin/relief/regime vocabulary can describe a played-out group.
// Each dimension is read from recorded agent state, never set; every blend weight is an engine posit. See docs/ontology/agent-layer-mapping.md.
import type { NativeCivilization } from './native-civilization';
import { express } from './native-temperament';
import { craftOf } from './native-power';
import { attachOf, resentOf } from './native-psyche';
import { basinOf, evaluateContact, type SapienceVector, type CivilizationalBasin, type ContactAffordance } from './civilization-affordance';

/** Engine posit: where a site at the world's average holding falls in the contract's surplus range (basin centroids span 0.09-0.24). */
export const SURPLUS_SCALE = 0.3;
const clamp = (x: number) => Math.max(0.01, Math.min(0.99, x));
const mean = (xs: number[]) => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
/** manipulation = body (manipulation locus) blended with learned craft; prediction = memory locus, steadied by security of attachment;
 *  communication = share of recent contacts at the site that succeeded; sociality = cohesion locus less grievance; surplus = what people hold, saturating. */
export function sapienceOfSite(w: NativeCivilization, siteId: string, window = 400): SapienceVector | undefined {
  const here = w.people.filter(p => p.diedAt === undefined && p.siteId === siteId); if (!here.length) return undefined;
  const ids = new Set(here.map(p => p.id)), recent = w.episodes.filter(e => e.tick > w.ticks - window && (ids.has(e.actor) || ids.has(e.listener)));
  // Surplus is read against the world's own holdings (a site holding the world average sits at SURPLUS_SCALE/2), since the contract's S* = 0.04 is a unit-free boundary.
  const all = w.people.filter(p => p.diedAt === undefined), avg = mean(all.map(p => p.store ?? 0)) || 1, k = mean(here.map(p => p.store ?? 0)) / avg;
  const comm = recent.length ? recent.filter(e => e.success).length / recent.length : 0.5;
  return [
    clamp(0.6 * mean(here.map(p => express(w, p, 'manipulation'))) + 0.4 * mean(here.map(craftOf))),
    clamp(mean(here.map(p => express(w, p, 'memory') * (0.6 + 0.8 * attachOf(p)) / 1.4))),
    clamp(comm),
    clamp(mean(here.map(p => express(w, p, 'cohesion') * (1 - 0.5 * resentOf(p))))),
    clamp(SURPLUS_SCALE * k / (k + 1)),
  ];
}
export interface SiteSignature { siteId: string; vector: SapienceVector; basin: CivilizationalBasin }
export const siteSignatures = (w: NativeCivilization): SiteSignature[] => w.sites.flatMap(s => { const v = sapienceOfSite(w, s.id); return v ? [{ siteId: s.id, vector: v, basin: basinOf(v) }] : []; });
export const siteContact = (w: NativeCivilization, a: string, b: string): ContactAffordance | undefined => { const x = sapienceOfSite(w, a), y = sapienceOfSite(w, b); return x && y ? evaluateContact(x, y) : undefined; };
