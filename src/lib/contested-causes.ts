import type { UnforcedAnomaly, AnomalyKind, SubstrateProperties } from './world-thread-types';

/**
 * Controversies: every recorded anomaly grouped by the cause it contradicts, with the living people still holding it.
 * A projection of the archive only; nothing is saved, nothing concluded. Readings list observations drawn from these
 * same records (no new evidence) and carry no verdict; normative adoption belongs to a later council record.
 */
export interface ContestedCause {
  causeId: string; causeKind: UnforcedAnomaly['expectation']['causeKind'];
  anomalies: UnforcedAnomaly[]; kinds: Partial<Record<AnomalyKind, number>>;
  holders: string[]; livingHolders: string[]; sites: string[];
}
export interface Person { id: string; diedAt?: number | undefined }

export function contestedCauses(all: readonly UnforcedAnomaly[], people: readonly Person[]): ContestedCause[] {
  const alive = new Set(people.filter(p => p.diedAt === undefined).map(p => p.id)), by = new Map<string, ContestedCause>();
  for (const a of all) {
    const c = by.get(a.expectation.causeId) ?? { causeId: a.expectation.causeId, causeKind: a.expectation.causeKind, anomalies: [], kinds: {}, holders: [], livingHolders: [], sites: [] };
    c.anomalies.push(a); c.kinds[a.kind] = (c.kinds[a.kind] ?? 0) + 1;
    if (!c.holders.includes(a.holderId)) { c.holders.push(a.holderId); if (alive.has(a.holderId)) c.livingHolders.push(a.holderId); }
    if (!c.sites.includes(a.contradiction.observedSiteId)) c.sites.push(a.contradiction.observedSiteId);
    by.set(c.causeId, c);
  }
  // Pressure first: a contradicted belief with living defenders is politics; with none it is archaeology.
  return [...by.values()].sort((a, b) => b.anomalies.length * (1 + b.livingHolders.length) - a.anomalies.length * (1 + a.livingHolders.length) || a.causeId.localeCompare(b.causeId));
}

export type Reading = { stance: 'Founder reading' | 'Ground reading' | 'Teller reading' | 'Skeptical reading'; observations: string[]; available: boolean };
/** Four readings, each restricted to records already in the folio. A reading is unavailable when its records are absent. */
export function readingsOf(c: ContestedCause, ground: (siteId: string) => SubstrateProperties | undefined): Reading[] {
  const fails = c.anomalies.filter(a => !a.contradiction.success).length, succ = c.anomalies.length - fails;
  const g = c.sites.map(ground).filter((x): x is SubstrateProperties => !!x);
  const span = (k: keyof SubstrateProperties) => g.length ? Math.max(...g.map(x => x[k])) - Math.min(...g.map(x => x[k])) : 0;
  const widest = (['hardness', 'porosity', 'saturation'] as const).map(k => [k, span(k)] as const).sort((a, b) => b[1] - a[1])[0]!;
  return [
    { stance: 'Founder reading', available: c.livingHolders.length > 0, observations: [`${c.livingHolders.length} of ${c.holders.length} holders still live and still hold it`] },
    { stance: 'Ground reading', available: c.sites.length > 1 && widest[1] > 0.05, observations: [`contradictions fall on ${c.sites.length} places`, `their ground differs most in ${widest[0]} (spread ${widest[1].toFixed(2)})`] },
    { stance: 'Teller reading', available: c.causeKind === 'teller', observations: [`${c.kinds.AUTHORITY_BREAKDOWN ?? 0} workings failed while the teller was honoured`] },
    { stance: 'Skeptical reading', available: c.anomalies.length > 1, observations: [`${fails} failures with the cause present`, ...(succ ? [`${succ} successes without it`] : [])] },
  ];
}
