// Only the myth is translated; ordinary objects and the immutable books are untouched.
import type { AmnesiacState, Citation } from './amnesiac';
import { cite, getBook, getParagraph, hash, motifs } from './library';

export interface MythPass { source: Citation; lens: Citation; output: string }
export interface MythEpisode { id: string; title: string; text: string; passes: MythPass[] }
export interface MasterMyth { title: string; episodes: MythEpisode[] }
const TITLES = ['The creation', 'The first law', 'The flood', 'The first death', 'The founding quarrel'];
const THEMES = { memory: 'the remembrance of the dead', water: 'the returning waters', power: 'the authority of the first households', faith: 'the unseen promise' };
function passage(bookId: number, seed: number): Citation {
  const book = getBook(bookId); let page = 1 + seed % book.pages, paragraph = 1 + (seed >>> 5) % 4;
  let text = getParagraph(book, page, paragraph)[0];
  if (!text) { page = 1; paragraph = 1; text = getParagraph(book, page, paragraph)[0] ?? ''; }
  return { text, cite: cite({ book, page, paragraph, sentence: 1 }), note: '' };
}
export function buildMasterMyth(s: AmnesiacState): MasterMyth {
  const seed = s.worldSeed ?? hash(s.places.slice(0, 3).map(p => p.id).join('|'));
  return { title: 'The Book of the First Households', episodes: TITLES.map((title, i) => {
    const sources = Array.from({ length: 6 }, (_, j) => passage((j + i) % 6, hash(`${seed}:myth:${i}:${j}`)));
    const first = sources[0];
    let text = first?.text ?? 'The first households gathered.';
    const passes: MythPass[] = [];
    for (const lens of sources.slice(1)) {
      const themes = motifs(lens.text), theme = THEMES[themes[0] ?? (i % 2 ? 'power' : 'memory')];
      const before = text;
      // Previous output is the next source. Keep the transformation bounded and inspectable.
      const remapped = before.replace(/\b(sea|water|river|tide)\b/gi, 'the returning waters').replace(/\b(king|prince|lord)\b/gi, 'the first keeper').replace(/\b(god|heaven|angel)\b/gi, 'the unseen promise');
      text = `${remapped.replace(/[.!?]+$/, '')} In the next telling, ${theme} explained ${title.toLowerCase()}.`;
      passes.push({ source: { text: before, cite: passes.length ? 'Prior myth reading (derived)' : first?.cite ?? '', note: 'Interpretation, not a witnessed event' }, lens, output: text });
    }
    return { id: `origin-${i}`, title, text, passes };
  }) };
}