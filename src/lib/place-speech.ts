// Dislocated voice: each resident names a place by the stratum they grew up with, so one site carries
// different names across generations. Pure and derived at read time; nothing is saved.
import { chronicleYear, type AmnesiacState, type CharacterCard, type SettlementBuilding } from './amnesiac';
import { kinAge } from './kinship';
import { epochsOf, rememberedEpoch, type BuildingEpoch } from './strata';

export interface PlaceSpeech { body: string; buildingId: string; known: BuildingEpoch; current: BuildingEpoch }

const words = (t: string) => t.toLowerCase().replace(/[^a-z' ]/g, ' ');

/** The local building the question names, by its name or any of its uses across time. */
export function placeAsked(s: AmnesiacState, c: CharacterCard, asked: string): SettlementBuilding | undefined {
  const q = ` ${words(asked)} `;
  const local = (s.world?.buildings ?? []).filter(b => b.communityId === c.communityId && b.completedTick !== undefined);
  return local.find(b => q.includes(` ${words(b.name).trim()} `)) ?? local.find(b => epochsOf(b).length > 1 && epochsOf(b).some(e => q.includes(` ${words(e.use).trim()} `)));
}

/** Answer about a place from the speaker's own childhood stratum. */
export function placeSpeech(s: AmnesiacState, c: CharacterCard, b: SettlementBuilding): PlaceSpeech {
  const ep = epochsOf(b), current = ep[ep.length - 1]!;
  const now = chronicleYear(s.world?.ticks ?? 0), born = now - kinAge(c, s);
  const known = rememberedEpoch(b, born);
  let body: string;
  if (known === current && ep.length > 1) {
    const before = ep[ep.length - 2]!;
    body = before.year > born + 8
      ? `The ${current.use}? Aye. It was the ${before.use} when I was small, before it became the ${current.use}.`
      : `It's the ${current.use}. That's all it has ever been, far as I know.`;
  } else if (known !== current) {
    body = `That was never a ${current.use}. It's the ${known.use}, whatever the young ones do there now.`;
  } else body = `The ${current.use}. It stands where it always has.`;
  return { body, buildingId: b.id, known, current };
}

export function placeInquiry(s: AmnesiacState, c: CharacterCard, asked: string): PlaceSpeech | undefined {
  const b = placeAsked(s, c, asked);
  return b ? placeSpeech(s, c, b) : undefined;
}
