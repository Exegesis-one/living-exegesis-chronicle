/**
 * Folio lexicon: each book heritage supplies the period vocabulary its readers use to name
 * strain, motive, ruin and wonder. Words are lexical knowledge only (glossed from the bundled
 * dictionary at render time), never evidence of events.
 */
import type { Heritage } from './corpus-reasoning';

export interface FolioTerms { book: string; strain: string; motive: string; self: string; ruin: string; radiance: string; doubt: string }

export const FOLIO_LEXICON: Record<Heritage, FolioTerms> = {
  urn: { book: 'Browne, Urn-Burial', strain: 'oblivion', motive: 'vainglory', self: 'ashes', ruin: 'sepulchre', radiance: 'resurrection', doubt: 'conjecture' },
  melancholy: { book: 'Burton, Anatomy of Melancholy', strain: 'melancholy', motive: 'choler', self: 'humour', ruin: 'distemper', radiance: 'phantasy', doubt: 'suspicion' },
  leviathan: { book: 'Melville, Moby-Dick', strain: 'monomania', motive: 'hunger', self: 'mariner', ruin: 'wreck', radiance: 'leviathan', doubt: 'omen' },
  contraries: { book: 'Blake, Songs', strain: 'experience', motive: 'jealousy', self: 'innocence', ruin: 'mill', radiance: 'vision', doubt: 'contrary' },
  preacher: { book: 'Ecclesiastes', strain: 'vexation', motive: 'vanity', self: 'labour', ruin: 'dust', radiance: 'wisdom', doubt: 'folly' },
  refusal: { book: 'Melville, Piazza Tales', strain: 'forlornness', motive: 'preference', self: 'scrivener', ruin: 'dead letter', radiance: 'enchantment', doubt: 'appearance' },
};

export const termsFor = (h: Heritage): FolioTerms => FOLIO_LEXICON[h];
