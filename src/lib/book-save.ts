// Compact saves reference unchanged bundled leaves; no transmission record is discarded.
import type { AmnesiacState, Community } from './amnesiac';
import { createCommunityText, worldSeedOf, type CommunityPassage } from './community-text';
import { readingForCitation } from './recursive-reading';
import LZString from 'lz-string';
import { separateConversationHistory } from './conversation-archive';
import { ensureKnowledge } from './replicators';
import { repairCharacterNames } from './unique-names';
import { ensureAtomicFoundations } from './atomic-culture';
import { repairSettlementNames } from './settlement-naming';
const { compressToUTF16, decompressFromUTF16 } = LZString;
export const compressBook = (s: AmnesiacState) => `EXEGESIS-LZ1:${compressToUTF16(encodeBook(s))}`;
type PackedCommunity = Omit<Community, 'text'> & { text?: NonNullable<Community['text']>; manuscript?: { leaves: { index: number; passage: CommunityPassage }[]; overallDivergence: number; lastMutatedTick: number; readings?: import('./community-text').CommunityText['readings'] } };
export function encodeBook(s: AmnesiacState): string {
  if (!s.world) return JSON.stringify(s);
  const communities: PackedCommunity[] = s.world.communities.map(g => {
    const { text, ...rest } = g; if (!text) return rest;
    return { ...rest, manuscript: { leaves: text.passages.flatMap((p, index) => p.transmissionLog.length || p.sacred || p.divergenceScore || !p.sourceAddress ? [{ index, passage: p }] : []), overallDivergence: text.overallDivergence, lastMutatedTick: text.lastMutatedTick, ...(text.readings ? { readings: text.readings } : {}) } };
  });
  return JSON.stringify({ ...s, world: { ...s.world, communities } });
}
export function decodeBook(input: string): AmnesiacState {
  const raw = input.startsWith('EXEGESIS-LZ1:') ? decompressFromUTF16(input.slice(13)) : input;
  if (!raw) throw new Error('Unreadable compressed book');
  const parsed = JSON.parse(raw) as AmnesiacState;
  if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.characters) || !Array.isArray(parsed.journal)) throw new Error('Not an EXEGESIS book');
  if (!parsed.world) return repairCharacterNames(parsed);
  const communities = (parsed.world.communities as PackedCommunity[]).map(g => {
    const { manuscript, ...rest } = g; if (!manuscript) return rest;
    const base = createCommunityText(g.id), passages = [...base.passages];
    for (const { index, passage } of manuscript.leaves) {
      if (!Number.isInteger(index) || index < 0 || index > passages.length) throw new Error('Invalid manuscript index');
      if (passage.sourceAddress && JSON.stringify(passage.sourceAddress) !== JSON.stringify(passages[index]?.sourceAddress)) throw new Error('Source coordinate changed');
      passages[index] = { ...passage, sourceAddress: passage.sourceAddress ? Object.freeze({ ...passage.sourceAddress }) : null };
    }
    return { ...rest, text: { communityId: g.id, passages, overallDivergence: manuscript.overallDivergence, lastMutatedTick: manuscript.lastMutatedTick, ...(manuscript.readings ? { readings: manuscript.readings } : {}) } };
  });
  return repairSettlementNames(ensureAtomicFoundations(repairCharacterNames(separateConversationHistory({ ...parsed, world: { ...parsed.world, communities } }))));
}
/** Legacy lives keep their names and parent capacities; capture their old source reading once. */
export function prepareBook(s: AmnesiacState): AmnesiacState {
  s = repairSettlementNames(ensureAtomicFoundations(repairCharacterNames(separateConversationHistory(s))));
  if (!s.world) return s;
  const communities = s.world.communities.map(g => ({ ...g, text: g.text ?? createCommunityText(g.id), foundedTick: g.foundedTick ?? Math.min(...s.journal.filter(j => j.heading === `A neighbour at ${g.name}`).map(j => j.tick ?? 0), s.world?.ticks ?? 0) }));
  const next = { ...s, worldSeed: worldSeedOf(s), world: { ...s.world, communities } };
  return ensureKnowledge({ ...next, characters: next.characters.map(c => {
    if (c.reading) return c;
    const g = communities.find(g => g.id === c.communityId);
    const label = c.memory?.citation.cite ?? c.entries.find(e => e.field === 'Name')?.citation.cite ?? '';
    const reading = g ? readingForCitation(next, g, label) : undefined; return reading ? { ...c, reading } : c;
  }) });
}