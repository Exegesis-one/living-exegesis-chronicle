// Opportunities alone create no receipts. Transmission executes the selected gathering.
import { chronicleYear, type AmnesiacState, type CharacterCard } from './amnesiac';
import { ledgerOf } from './events';
import { kinAge } from './kinship';
import { adoptedReplicators, tradeOf, type EtiologyReplicator } from './replicators';
import type { PerformanceContext, PerformanceKind } from './oral-mnemonics';
export interface OralPerformance { node: EtiologyReplicator; context: PerformanceContext }
export function performanceEligible(s: AmnesiacState, c: CharacterCard): boolean {
  return c.diedAt === undefined && !!c.communityId && (c.kin?.bornYear === undefined || c.kin.bornYear <= chronicleYear(s.world?.ticks ?? 0));
}
const kin = (a: CharacterCard, b: CharacterCard) => (a.kin?.parents ?? []).includes(b.id) || (a.kin?.children ?? []).includes(b.id) || (b.kin?.parents ?? []).includes(a.id);
const worked = (c: CharacterCard, tick: number) => c.life?.log.some(e => e.tick <= tick && e.tick >= tick - 12 && (e.kind === 'craft' || (e.kind === 'environment' && /gathered|hunted|work/i.test(e.text))));
const observed = (c: CharacterCard, tick: number) => c.life?.log.some(e => e.tick <= tick && e.tick >= tick - 12 && e.kind === 'social' && /kept .*observance/i.test(e.text));
export function planOralPerformance(s: AmnesiacState, source: CharacterCard, node: EtiologyReplicator, kind: PerformanceKind): OralPerformance | undefined {
  const tick = s.world?.ticks ?? 0;
  if (!s.world || !node.payload.oral || !performanceEligible(s, source) || !adoptedReplicators(s, source).some(n => n.id === node.id) || tick < node.tick) return undefined;
  const event = ledgerOf(s).find(e => e.id === node.payload.eventId);
  const locals = s.characters.filter(c => c.communityId === source.communityId && performanceEligible(s, c) && (c.bonds?.[source.id] ?? 0) > -2);
  const held = (c: CharacterCard) => adoptedReplicators(s, c).some(n => n.id === node.id);
  const ritualIds = new Set(adoptedReplicators(s, source).filter(n => n.domain === 'ritual').map(n => n.id));
  let audience: CharacterCard[] = [], groundId = '';
  if (kind === 'nursery') {
    if (kinAge(source, s) < 16) return undefined;
    const children = locals.filter(c => c.id !== source.id && kinAge(c, s) <= 13 && kin(source, c));
    if (!children.length) return undefined;
    audience = [source, ...children]; groundId = `kin:${source.id}`;
  } else if (kind === 'work') {
    if (!worked(source, tick)) return undefined;
    audience = locals.filter(c => tradeOf(c) === tradeOf(source) && worked(c, tick)); groundId = `work:${source.id}:${tick}`;
  } else if (kind === 'mourning') {
    if (node.payload.oral.regime !== 'elegiac' || event?.kind !== 'death') return undefined;
    const fresh = event.year <= chronicleYear(tick) && event.year >= chronicleYear(tick) - 1;
    audience = locals.filter(c => (fresh && event.witnesses?.includes(c.id)) || (held(c) && c.oralReceipts?.some(r => r.accepted && r.nodeId === node.id && r.performance?.kind === 'mourning')));
    groundId = event.id;
  } else {
    if (!observed(source, tick) || !ritualIds.size) return undefined;
    audience = locals.filter(c => observed(c, tick) && adoptedReplicators(s, c).some(n => ritualIds.has(n.id)));
    groundId = [...ritualIds].sort()[0] ?? '';
  }
  audience = [source, ...audience.filter(c => c.id !== source.id)].slice(0, 60);
  if (audience.length < 2) return undefined;
  const singers = audience.filter(held);
  if (kind !== 'nursery' && singers.length < 2) return undefined;
  const audienceIds = audience.map(c => c.id), singerIds = singers.map(c => c.id);
  return { node, context: { id: `performance:${node.id}:${source.id}:${kind}:${tick}`, kind, tick, sourceId: source.id, audienceIds, singerIds, audienceCount: audienceIds.length, participationRate: singerIds.length / audienceIds.length, emotionalIntensity: kind === 'mourning' ? 1 : kind === 'nursery' ? 0.9 : kind === 'work' ? 0.5 : 0.65, groundId } };
}