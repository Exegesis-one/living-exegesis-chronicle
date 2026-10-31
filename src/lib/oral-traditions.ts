// Oral traditions are held graph variants, not an imagined childhood archive.
import { characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import { ledgerOf } from './events';
import { adoptedReplicators } from './replicators';
import { realizeOral, type OralGeometry } from './oral-atoms';
export type OralForm = 'taboo' | 'couplet' | 'saying';
export type ReasonState = 'fresh' | 'blurred' | 'bare';
export interface OralTradition {
  id: string; communityId: string; eventId: string; year: number; clusterId: string;
  form: OralForm; words: string; reason: string; reasonState: ReasonState;
  placeName: string; witnessIds: string[]; geometry: OralGeometry;
}
export function oralTraditions(s: AmnesiacState, communityId: string): OralTradition[] {
  const ids = new Set(s.characters.filter(c => c.communityId === communityId && c.diedAt === undefined)
    .flatMap(c => adoptedReplicators(s, c).map(n => n.id)));
  return (s.world?.knowledge?.nodes ?? []).flatMap(n => {
    if (!ids.has(n.id) || n.domain !== 'etiology' || !n.payload.oral) return [];
    const g = n.payload.oral, event = ledgerOf(s).find(e => e.id === n.payload.eventId);
    if (!event) return [];
    const reasonState: ReasonState = g.explanation > 0.65 ? 'fresh' : g.explanation > 0 ? 'blurred' : 'bare';
    return [{ id: n.id, communityId, eventId: event.id, year: event.year, clusterId: g.clusterId,
      form: g.form, words: realizeOral(g), geometry: g, reasonState,
      reason: reasonState === 'fresh' ? `This version points to year ${event.year}: ${event.text}` : reasonState === 'blurred' ? 'The version retains an old event pointer, not a complete explanation.' : 'The words survive without their explanation.',
      placeName: s.world?.communities.find(c => c.id === event.settlementId)?.name ?? '', witnessIds: event.witnesses ?? [] }];
  });
}
/** Only actual saved childhood receipts, never age eligibility or co-residence. */
export function traditionsHeard(s: AmnesiacState, c: CharacterCard, _bornYear: number): OralTradition[] {
  const receipts = (c.oralReceipts ?? []).filter(r => r.accepted && r.age >= 4 && r.age <= 13);
  return receipts.map(r => ({ id: r.nodeId, communityId: c.communityId ?? '', eventId: r.eventId,
    year: r.year, clusterId: r.geometry.clusterId, form: r.geometry.form, words: r.words,
    geometry: r.geometry, reasonState: r.geometry.explanation > 0.65 ? 'fresh' : r.geometry.explanation > 0 ? 'blurred' : 'bare',
    reason: 'A saved telling, not a memory of the originating event.', placeName: '', witnessIds: [] }));
}
export function teacherOf(s: AmnesiacState, t: OralTradition, learner: CharacterCard): CharacterCard | undefined {
  const receipt = learner.oralReceipts?.find(r => r.accepted && r.nodeId === t.id);
  return receipt ? s.characters.find(c => c.id === receipt.fromId) : undefined;
}
export const teacherName = (c: CharacterCard) => characterName(c, 0);
