/**
 * Pure lexical forms per archetype. Each helper refuses seeds from the wrong quadrant, so an
 * unforeseeable fever can never yield a watcher and smuggling never yields an office — that
 * refusal is enforced by the archetype check below, not by which failure kind happens to have
 * populated word banks, so it survives the word source changing underneath it.
 * Grammars differ by construction, not by vocabulary:
 *  - observer:   [observable medium]-[sensing agent]       (Pfar-Ligeher)
 *  - office:     [office]-of-the-[site]                    (Tul of the Wechi)
 *  - figure:     [symptom]-[thief|wife|stealer]             (Breath-Chuna)
 *  - rite:       [substance]-at-[threshold]                (Qas-at-Lichel)
 *  - nickname:   [marginal place]-[receptive sense]         (Bar-Lane-Ear)
 * Roots are drawn from phoneme-emergence.ts: each community's own derived phoneme inventory,
 * salted by the seed's own id (which already carries failureKind and settlement) and the slot's
 * role, so words vary by place and by what's being named without a hand-typed vocabulary — see
 * src/lib/AGENTS.md on the corpus-fidelity gap this closes. No world mutation.
 */
import type { AmnesiacState } from './amnesiac';
import { hash } from './library';
import type { CulturalArtifactSeed } from './cultural-routing';
import { communityPhonemes, wordBank } from './phoneme-emergence';

const pick = <T,>(xs: readonly T[], seed: CulturalArtifactSeed, salt: string): T | undefined =>
  xs.length ? xs[(hash(`${seed.id}:${salt}`) >>> 0) % xs.length] : undefined;

/** A short list of candidate words for one naming slot, drawn from this community's own derived
 *  phoneme inventory and salted by the seed's own id plus the slot's role — the same shape as the
 *  hand-typed arrays this replaces, so `pick` above still chooses one deterministically. */
function bank(s: AmnesiacState, communityId: string, seed: CulturalArtifactSeed, slot: string, syllables: 1 | 2 | 3): string[] {
  return wordBank(communityPhonemes(s, communityId), `${seed.id}:${slot}`, 3, syllables);
}

export function generateObserverRole(s: AmnesiacState, communityId: string, seed: CulturalArtifactSeed): string | null {
  if (seed.archetype !== 'SpecialistWatcher') return null;
  const m = pick(bank(s, communityId, seed, 'medium', 1), seed, 'medium');
  const sense = pick(bank(s, communityId, seed, 'sense', 2), seed, 'sense');
  return m && sense ? `${m}-${sense}` : null;
}

export function generateInstitutionalTitle(s: AmnesiacState, communityId: string, seed: CulturalArtifactSeed): string | null {
  if (seed.archetype !== 'SpecialistWatcher') return null;
  const office = pick(bank(s, communityId, seed, 'office', 1), seed, 'office');
  const site = pick(bank(s, communityId, seed, 'site', 2), seed, 'site');
  return office && site ? `${office} of the ${site}` : null;
}

export function generateEtiologicalFigure(s: AmnesiacState, communityId: string, seed: CulturalArtifactSeed): string | null {
  if (seed.archetype !== 'ApotropaicRite') return null;
  const symptom = pick(bank(s, communityId, seed, 'symptom', 1), seed, 'symptom');
  const agent = pick(bank(s, communityId, seed, 'agent', 2), seed, 'agent');
  return symptom && agent ? `${symptom}-${agent}` : null;
}

export function generateThresholdRite(s: AmnesiacState, communityId: string, seed: CulturalArtifactSeed): string | null {
  if (seed.archetype !== 'ApotropaicRite') return null;
  const substance = pick(bank(s, communityId, seed, 'substance', 1), seed, 'substance');
  const threshold = pick(bank(s, communityId, seed, 'threshold', 2), seed, 'threshold');
  return substance && threshold ? `${substance}-at-${threshold}` : null;
}

export function generateNickname(s: AmnesiacState, communityId: string, seed: CulturalArtifactSeed): string | null {
  if (seed.archetype !== 'VigilantHabit') return null;
  const lane = pick(bank(s, communityId, seed, 'lane', 1), seed, 'lane');
  const sense = pick(bank(s, communityId, seed, 'sense', 2), seed, 'sense');
  return lane && sense ? `${lane}-${sense}` : null;
}
