// Multiple overlapping social processes, not saved factions.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { tradeOf, unit } from './replicators';
import { lifeOf } from './livelihood';
export interface ActiveInfluence { sourceId: string; strength: number; channels: ('kin' | 'craft' | 'neighbour' | 'bond' | 'trade')[]; prestige: number; envy: number; notoriety: number }
export function activeInfluences(s: AmnesiacState, c: CharacterCard): ActiveInfluence[] {
  const kin = new Set([...(c.kin?.parents ?? []), ...(c.kin?.children ?? []), ...(c.kin?.spouseId ? [c.kin.spouseId] : [])]);
  const trades = new Set((c.life?.log ?? []).filter(e => e.kind === 'barter').map(e => e.withId));
  return s.characters.filter(p => p.id !== c.id && p.diedAt === undefined).flatMap(p => {
    const channels: ActiveInfluence['channels'] = [];
    if (kin.has(p.id)) channels.push('kin');
    if (p.communityId === c.communityId && p.communityId) { channels.push('neighbour'); if (tradeOf(p) === tradeOf(c)) channels.push('craft'); }
    if (c.bonds?.[p.id] !== undefined) channels.push('bond');
    if (trades.has(p.id)) channels.push('trade');
    if (!channels.length) return [];
    const prestige = unit(0.2 + lifeOf(p).morale / 12 + (lifeOf(p).coins ?? 0) / 40);
    const envy = unit(((lifeOf(p).coins ?? 0) - (lifeOf(c).coins ?? 0)) / 30) * (lifeOf(c).drive === 'restitution' ? 1 : 0.3);
    const notoriety = unit(Object.values(p.bonds ?? {}).filter(v => v < -1).length / 6);
    const strength = Math.max(-1, Math.min(1, (c.bonds?.[p.id] ?? 0) / 5 + (kin.has(p.id) ? 0.35 : 0) + (channels.includes('craft') ? 0.25 : 0) + (channels.includes('trade') ? 0.2 : 0) + 0.1 - envy));
    return [{ sourceId: p.id, strength, channels, prestige, envy, notoriety }];
  }).sort((a, b) => Math.abs(b.strength) - Math.abs(a.strength) || a.sourceId.localeCompare(b.sourceId)).slice(0, 12);
}
export function triadicTarget(ab: number, bc: number, ac: number): number {
  if (ab === 0 || bc === 0) return ac;
  return Math.max(-5, Math.min(5, Math.round((ac + Math.sign(ab * bc) * Math.min(Math.abs(ab), Math.abs(bc)) * 0.25) * 100) / 100)) || 0; // never -0, so saves round-trip
}
export function applyTriad(s: AmnesiacState, aId: string, bId: string, cId: string): AmnesiacState {
  if (new Set([aId, bId, cId]).size !== 3) return s;
  const a = s.characters.find(c => c.id === aId), b = s.characters.find(c => c.id === bId), c = s.characters.find(c => c.id === cId);
  if (!a || !b || !c || [a, b, c].some(p => p.diedAt !== undefined)) return s;
  const ab = a.bonds?.[bId] ?? 0, bc = b.bonds?.[cId] ?? 0, ac = a.bonds?.[cId] ?? 0;
  const next = triadicTarget(ab, bc, ac); if (next === ac) return s;
  return { ...s, characters: s.characters.map(p => p.id === aId ? { ...p, bonds: { ...p.bonds, [cId]: next } } : p) };
}