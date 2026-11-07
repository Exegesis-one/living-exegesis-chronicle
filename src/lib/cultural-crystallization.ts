/**
 * Layer two of civic-title naming. Layer one (cultural-routing.ts + cultural-morphology.ts)
 * already gives each community its own independently-coined office title, drawn deterministically
 * from its own real failure history — the local-coinage stage of koineization (Trudgill). This
 * module is the crystallization stage: a title spreads to a shared form only once communities that
 * each coined their own name for the SAME recurring problem have actually met, and only the
 * majority form wins. "Met" reuses tradeContact — the real, already-existing contact signal
 * mutateCommunityText (community-text.ts) already uses to slow a community's own text drift on
 * contact, so crystallization and semantic stabilization are keyed on the same real event, not two
 * competing notions of "contact." A lone neighbour's name never overrides the local one on a bare
 * tie (Trudgill's majority principle, not mere exposure); nothing here is saved — every call
 * re-derives from the real event ledger and community list, same as the rest of this layer.
 */
import type { AmnesiacState } from './amnesiac';
import { tradeContact } from './community-text';
import { routeCulturalSeeds, type CulturalArtifactSeed } from './cultural-routing';
import { generateInstitutionalTitle } from './cultural-morphology';

/** The institutional title this community would actually use for `seed`'s question, once real
 *  contact with other communities sharing the same recurring problem is weighed. Only
 *  'SpecialistWatcher' seeds carry an institutional title at all (the rest is cultural-morphology's
 *  own refusal, not a new restriction here). */
export function crystallizedInstitutionalTitle(s: AmnesiacState, communityId: string, seed: CulturalArtifactSeed): string | null {
  if (seed.archetype !== 'SpecialistWatcher') return null;
  const own = generateInstitutionalTitle(s, communityId, seed);
  if (!own) return null;
  const events = s.world?.events ?? [];
  const contactTitles = (s.world?.communities ?? [])
    .filter(g => g.id !== communityId && tradeContact(s, communityId, g.id))
    .flatMap(g => {
      const theirs = routeCulturalSeeds(events, g.id).find(x => x.failureKind === seed.failureKind);
      const title = theirs ? generateInstitutionalTitle(s, g.id, theirs) : null;
      return title ? [title] : [];
    });
  if (!contactTitles.length) return own; // no real contact yet: local coinage stands uncontested
  const tally = new Map<string, number>([[own, 1]]);
  for (const t of contactTitles) tally.set(t, (tally.get(t) ?? 0) + 1);
  const [winner, count] = [...tally].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]!;
  return count > (tally.get(own) ?? 0) ? winner : own; // strict majority only; a tie keeps the local form
}
