// Presentation-only local references. Never rewrite the saved source citation.
import type { AmnesiacState, Citation, Community } from './amnesiac';
import { coordinateFromCite, playerCommunity, type CitationCoordinate } from './community-text';

export function codexAddress(a: CitationCoordinate | null, community?: Community): string {
  const name = community ? `${community.name} codex` : 'Survey codex';
  return a ? `${name} · book ${a.bookId + 1} · folio ${a.page} ¶${a.paragraph} s.${a.sentence}` : `${name} · local account`;
}
export function codexCitation(s: AmnesiacState, citation: Pick<Citation, 'cite'> | string, communityId?: string): string {
  const g = s.world?.communities.find(c => c.id === communityId) ?? playerCommunity(s);
  return codexAddress(coordinateFromCite(typeof citation === 'string' ? citation : citation.cite), g);
}