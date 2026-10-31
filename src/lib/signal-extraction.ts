// Existing event kinds are adapted, not invented. Source motifs and conversation are never evidence.
import type { AmnesiacState, Community } from './amnesiac';
import type { WorldEvent } from './events';
import { ledgerOf } from './events';
import { lifeOf } from './livelihood';
import { pressureOf } from './drive-pressure';
import { deedsOf, situate, type Prior } from './sellarsian';
import { CHANNELS, clampUnit, zeroVector, type SignalVector, type SignalChannel } from './depth-engine';
export type PressureEventType = 'resource_depletion' | 'building_neglect' | 'workshop_failure' | 'production_slowdown' | 'workshop_idle' | 'residue_overflow' | 'dispute_unresolved' | 'council_deadlock' | 'transgression_unpunished' | 'warrant_broken' | 'myth_generated' | 'claim_contradicted' | 'boundary_dispute' | 'trade_impasse' | 'migration_conflict';
export interface PressureEvidence { type: PressureEventType; severity: 0.2 | 0.5 | 0.8 | 1 }
export const EVENT_CHANNEL: Record<PressureEventType, SignalChannel> = {
  resource_depletion: 'material_stress', building_neglect: 'material_stress', workshop_failure: 'material_stress',
  production_slowdown: 'kinetic_drag', workshop_idle: 'kinetic_drag', residue_overflow: 'kinetic_drag',
  dispute_unresolved: 'social_strain', council_deadlock: 'social_strain', transgression_unpunished: 'social_strain',
  warrant_broken: 'schema_pressure', myth_generated: 'schema_pressure', claim_contradicted: 'schema_pressure',
  boundary_dispute: 'boundary_friction', trade_impasse: 'boundary_friction', migration_conflict: 'boundary_friction',
};
export function localEvent(s: AmnesiacState, g: Community, e: WorldEvent): boolean {
  return e.settlementId === g.id || (e.witnesses ?? []).some(id => g.residents.includes(id));
}
export function eventPressure(s: AmnesiacState, e: WorldEvent): PressureEvidence[] {
  if (e.pressure) return e.pressure;
  const out: PressureEvidence[] = [];
  if (e.kind === 'blight') out.push({ type: 'resource_depletion', severity: 0.8 });
  if (e.kind === 'flood' || e.kind === 'wreck') out.push({ type: 'resource_depletion', severity: 0.5 });
  if (e.kind === 'repurpose' && /ruin|neglect|decay/i.test(e.text)) out.push({ type: 'building_neglect', severity: 0.5 });
  if (e.kind === 'craft' && /spoiled|failed|broken|failure/i.test(e.text)) out.push({ type: 'workshop_failure', severity: 0.5 });
  const resolution = s.world?.events?.some(r => r.arbitration?.questionId && r.arbitration.questionId === e.arbitration?.questionId && r.kind === 'ruling');
  if (e.kind === 'dispute' && !resolution) out.push({ type: 'dispute_unresolved', severity: 0.5 });
  if (e.kind === 'crime' || e.kind === 'raid') out.push({ type: 'transgression_unpunished', severity: e.kind === 'raid' ? 0.8 : 0.5 });
  const homes = new Set((e.witnesses ?? []).map(id => s.characters.find(c => c.id === id)?.communityId).filter(Boolean));
  if (homes.size > 1 && (e.kind === 'dispute' || e.kind === 'raid')) out.push({ type: 'boundary_dispute', severity: 0.8 });
  return out;
}
/** Exposure-normalized event count, with a minimum activity floor for small settlements. */
export function extractGenerationSignals(s: AmnesiacState, g: Community, start: number, end: number, population = g.residents.length) {
  const values = zeroVector(), eventIds: string[] = [];
  const normalization = Math.max(4, population * 2) * Math.max(1 / 240, (end - start) / 240);
  for (const e of ledgerOf(s)) {
    const tick = e.tick ?? e.year * 12;
    if (tick <= start || tick > end || !localEvent(s, g, e)) continue;
    const evidence = eventPressure(s, e); if (evidence.length) eventIds.push(e.id);
    for (const p of evidence) values[EVENT_CHANNEL[p.type]] += p.severity / normalization;
  }
  for (const k of CHANNELS) values[k] = clampUnit(values[k]);
  return { values, eventIds };
}
/** Read actual needs/decay/retelling alongside events, since historical logging is deliberately sparse. */
export function currentSignals(s: AmnesiacState, g: Community): SignalVector {
  const people = s.characters.filter(c => c.diedAt === undefined && g.residents.includes(c.id));
  const n = Math.max(1, people.length), bs = (s.world?.buildings ?? []).filter(b => b.communityId === g.id);
  const workshops = bs.filter(b => b.kind === 'workshop' && b.completedTick !== undefined && (b.state !== 'ruined' && b.state !== 'salvaged'));
  const material = people.reduce((a, c) => a + clampUnit((3 - lifeOf(c).food) / 3), 0) / n;
  const neglect = bs.filter(b => b.state !== undefined).length / Math.max(1, bs.length);
  const stress = people.reduce((a, c) => a + pressureOf(s, c) / 10, 0) / n;
  const conjectures = people.reduce((a, c) => a + Math.min(1, (c.attentional?.beliefs.length ?? 0) / 8), 0) / n;
  const dissonance = people.reduce((sum, c) => {
    const priors = new Map<string, Prior>(); let strain = 0;
    for (const deed of [...deedsOf(s, c)].reverse()) {
      const id = deed.actorId; if (!deed.witnessed || !id) continue;
      const bond = c.bonds?.[id] ?? 0;
      const prior = priors.get(id) ?? (bond ? { hostile: bond < 0, confidence: Math.min(0.95, 0.4 + Math.abs(bond) * 0.15), intake: 'coherent' as const } : undefined);
      const result = situate(prior, deed); priors.set(id, result.prior); strain = clampUnit(strain + result.strain);
    }
    return sum + strain;
  }, 0) / n;
  const residue = workshops.reduce((a, b) => a + Math.max(0, (s.world?.ticks ?? 0) - (b.completedTick ?? 0)) * 0.004, 0) / Math.max(1, workshops.length);
  const hostile = people.reduce((a, c) => a + Object.entries(c.bonds ?? {}).filter(([id, v]) => v < -1 && s.characters.some(o => o.id === id && o.communityId !== g.id)).length, 0) / n;
  return { material_stress: clampUnit(material * 0.8 + neglect * 0.2), kinetic_drag: clampUnit(residue * 0.5 + neglect * 0.3 + dissonance * 0.3), social_strain: clampUnit(stress * 0.8 + (g.disputes?.length ?? 0) / (n * 5)), schema_pressure: clampUnit(conjectures * 0.4 + dissonance * 0.6), boundary_friction: clampUnit(hostile / 3) };
}