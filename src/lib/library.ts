import corpus from './corpus/books.json';

export const GENRES = ['philosophy', 'travel writing', 'poetry', 'religion', 'fiction'] as const;
export type Genre = (typeof GENRES)[number];
export const TOTAL_BOOKS = corpus.length;
export const BOOKS_PER_GENRE = 1;
export const PAGES_PER_BOOK = Math.max(...corpus.map(b => Math.ceil(b.paragraphs.length / 4)));
export type Motif = 'memory' | 'water' | 'power' | 'faith';
export interface Book { id: number; title: string; author: string; genre: Genre; year: number; source: string; edition: string; pages: number }
export interface Passage { book: Book; page: number; paragraph: number; sentence: number; text: string; cite: string }
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
/** Keeps generated identifiers unique against everything already recorded, so cleared buildings never free their old id for reuse. */
export function uniqueId(taken: readonly string[], base: string): string {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}
export function getBook(id: number): Book {
 const i = ((Math.trunc(id) % TOTAL_BOOKS) + TOTAL_BOOKS) % TOTAL_BOOKS;
 const b = corpus[i];
 if (!b) throw new Error('Unknown book');
 return { id: i, title: b.title, author: b.author, genre: b.genre as Genre, year: b.year, source: b.source, edition: b.edition, pages: Math.ceil(b.paragraphs.length / 4) };
}
export function getParagraph(book: Book, page: number, paragraph: number): string[] {
 const text = corpus[book.id]?.paragraphs[(page - 1) * 4 + paragraph - 1];
 if (!text || page < 1 || paragraph < 1 || paragraph > 4) return [];
 return text.match(/[^.!?]+(?:[.!?]+[”’"']*|$)/g)?.map(s => s.trim()).filter(Boolean) ?? [text];
}
export function getSentence(book: Book, page: number, paragraph: number, sentence: number) { return getParagraph(book, page, paragraph)[sentence - 1] ?? ''; }
export function cite(p: Omit<Passage, 'text' | 'cite'>) { return `${p.book.title} — ${p.book.author} · folio ${p.page} ¶${p.paragraph} s.${p.sentence}`; }
export function drawPassage(seed: number, genre?: Genre): Passage {
 const r = rng(seed); const candidates = corpus.filter(b => !genre || b.genre === genre);
 const chosen = candidates[Math.floor(r() * candidates.length)] ?? corpus[0];
 if (!chosen) throw new Error('Empty corpus');
 const book = getBook(chosen.id); const index = Math.floor(r() * chosen.paragraphs.length);
 const page = Math.floor(index / 4) + 1, paragraph = index % 4 + 1;
 const sentences = getParagraph(book, page, paragraph); const sentence = 1 + Math.floor(r() * sentences.length);
 const base = { book, page, paragraph, sentence };
 return { ...base, text: getSentence(book, page, paragraph, sentence), cite: cite(base) };
}
export function drawPassages(count: number, seed = Date.now()) { return Array.from({ length: count }, (_, i) => drawPassage(seed + i * 104729)); }
export function motifs(text: string): Motif[] {
 const rules: Record<Motif, RegExp> = { memory: /memory|remember|forgot|dead|grave|buried|ashes|urn|time/i, water: /water|sea|whale|river|tide|ocean|ship|fish/i, power: /king|prince|power|rule|tyran|law|ambition|honour|pride/i, faith: /god|soul|heaven|angel|faith|holy|spirit|prayer/i };
 return (Object.keys(rules) as Motif[]).filter(k => rules[k].test(text));
}
const motifPassages = new Map<Motif, Passage[]>();
export function passageForMotif(motif: Motif, seed: number): Passage {
 if (!motifPassages.size) {
   for (const m of ['memory', 'water', 'power', 'faith'] as Motif[]) motifPassages.set(m, []);
   for (const b of corpus) { const book = getBook(b.id); b.paragraphs.forEach((_, i) => { const page = Math.floor(i / 4) + 1, paragraph = i % 4 + 1; getParagraph(book, page, paragraph).forEach((text, j) => {
     const base = { book, page, paragraph, sentence: j + 1 };
     const passage = { ...base, text, cite: cite(base) };
     for (const m of motifs(text)) motifPassages.get(m)?.push(passage);
   }); }); }
 }
 const choices = motifPassages.get(motif) ?? [];
 return choices[Math.floor(rng(seed)() * choices.length)] ?? drawPassage(seed);
}
