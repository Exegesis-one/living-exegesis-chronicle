// Anomaly archive: a read-time index of where held etiologies and later receipts disagree.
// Nothing is simulated, drawn or saved; every anomaly cites an existing etiology and an existing receipt.
// Only receipts recorded after the etiology formed count, so no belief is tested against its own past.
import type { NativeCivilization } from './native-civilization';
import type { SubstrateProperties, UnforcedAnomaly } from './world-thread-types';

const gap = (a: SubstrateProperties, b: SubstrateProperties) =>
  Math.max(Math.abs(a.hardness - b.hardness), Math.abs(a.porosity - b.porosity), Math.abs(a.saturation - b.saturation));

/** Engine posit: ground counts as "other ground" for a scope anomaly at the C2 spread line. */
export const SCOPE_GAP = 0.25;

export function detectAnomalies(w: NativeCivilization, ground: ReadonlyMap<string, SubstrateProperties> = new Map()): UnforcedAnomaly[] {
  const tickOf = new Map(w.episodes.map(e => [e.id, e.tick]));
  const ecology = new Map(w.sites.map(s => [s.id, s.ecologyId]));
  const byGame = new Map<string, NativeCivilization['episodes']>();
  for (const e of w.episodes) (byGame.get(e.gameId) ?? byGame.set(e.gameId, []).get(e.gameId))?.push(e);
  const out: UnforcedAnomaly[] = [];
  for (const p of w.people) for (const x of p.etiologies ?? []) {
    const formed = tickOf.get(x.grounds[0] ?? '') ?? 0;
    const later = (byGame.get(x.practiceId) ?? []).filter(e => e.tick > formed && e.actor === p.id);
    const mk = (kind: UnforcedAnomaly['kind'], e: (typeof later)[number], site: string, counter?: string, snap = ground.get(site)): UnforcedAnomaly => ({
      id: `anomaly:${kind}:${x.id}:${e.id}`, kind, etiologyId: x.id, holderId: p.id, practiceKey: x.practiceId,
      expectation: { causeKind: x.causeKind, causeId: x.causeId },
      contradiction: { receiptId: e.id, observedSiteId: site, tick: e.tick, success: e.success, outcome: e.outcome },
      ...(counter ? { counterReceiptId: counter } : {}), ...(snap ? { groundSnapshot: snap } : {}) });
    const seen = new Map<string, (typeof later)[number]>(); // first result per site, for scope comparison
    for (const e of later) {
      const site = e.visitSiteId ?? p.siteId, present = ecology.get(site) === x.causeId;
      if (x.causeKind === 'organism' && present && !e.success) out.push(mk('YIELD_FAILURE', e, site));
      else if (x.causeKind === 'organism' && !present && e.success) out.push(mk('BOUNDARY_TRANSGRESSION', e, site));
      else if (x.causeKind === 'material' && !e.success) out.push(mk('YIELD_FAILURE', e, site));
      else if (x.causeKind === 'teller' && !e.success) out.push(mk('AUTHORITY_BREAKDOWN', e, site));
      for (const [other, o] of seen) {
        const a = ground.get(site), b = ground.get(other);
        if (other !== site && o.success !== e.success && a && b && gap(a, b) >= SCOPE_GAP) { out.push(mk('GROUND_DIVERGENCE', e, site, o.id)); break; }
      }
      if (!seen.has(site)) seen.set(site, e);
    }
  }
  return out;
}
