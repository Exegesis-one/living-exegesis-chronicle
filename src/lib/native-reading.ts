// What a resident has taken from the books she knows (scripts/build-reading.ts): ideas, never sentences. Every resident has the whole shelf,
// but what stays differs: how much she retains (lens retention), which books she dwells in (a personal affinity, widened by openness), and
// which ideas in them are strong enough to stay. An idea is a focus and the words that keep company with it in the scenes it turns up in,
// with how those scenes lean (harm, warning, wrong, deed): a constellation of the same kind as her own (native-constellation.ts), but taken
// in by reading, so it is weighted down by her skepticism as testimony is. The form of telling she has taken from the shelf is read the
// same way: a blend of the books she dwells in, as rates (who speaks, who is addressed, how much is said aloud, how long the sentences run).
// Nothing here quotes a book; nothing from it is cited as what happened in this world.
import reading from './corpus/reading.json';
import { hash } from './library';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { lensOf } from './native-inner';

export interface Idea { book: string; focal: string; n: number; members: readonly (readonly [string, number, number])[]; feel: { harm: number; warning: number; wrong: number; deed: number } }
export interface Form { I: number; we: number; you: number; he: number; said: number; ask: number; past: number; now: number; comma: number; sentence: number; and: number }
interface Book { id: string; title: string; words: number; scenes: number; public: boolean; form: Form; ideas: Idea[] }
const BOOKS = (reading as unknown as (Omit<Book, 'ideas'> & { ideas: Omit<Idea, 'book'>[] })[]).map(b => ({ ...b, ideas: b.ideas.map(i => ({ ...i, book: b.id })) })) as Book[];
export const SHELF = BOOKS.map(b => ({ id: b.id, title: b.title }));
const u = (...k: (string | number)[]) => (hash(k.join(':')) % 100000) / 100000;
/** How strongly an idea stands in its own book, 0..1 (by rank). */
const STRENGTH = new Map<Idea, number>(); for (const b of BOOKS) b.ideas.forEach((i, r) => STRENGTH.set(i, 1 - r / Math.max(1, b.ideas.length)));
const cache = new WeakMap<NativePerson, { key: string; ideas: Idea[]; books: Map<string, number> }>();
/** How near each book is to her: a personal liking, wider where she is open. */
export function affinity(w: NativeCivilization, p: NativePerson): Map<string, number> {
  const lens = lensOf(w, p), m = new Map<string, number>();
  for (const b of BOOKS) m.set(b.id, Math.max(0.1, 0.3 + 1.4 * u(w.descent.seed, p.id, b.id, 'like') ** (1.5 - lens.openness)));
  return m;
}
export function heldIdeas(w: NativeCivilization, p: NativePerson): Idea[] {
  const lens = lensOf(w, p), key = `${lens.retention.toFixed(2)}:${lens.openness.toFixed(2)}`, hit = cache.get(p); if (hit && hit.key === key) return hit.ideas;
  const aff = affinity(w, p), K = Math.round(30 + 150 * lens.retention);
  const scored = BOOKS.flatMap(b => b.ideas.map(i => ({ i, s: STRENGTH.get(i)! * aff.get(b.id)! * (0.6 + 0.8 * u(w.descent.seed, p.id, b.id, i.focal)) })));
  const ideas = scored.sort((a, b) => b.s - a.s || (a.i.focal < b.i.focal ? -1 : 1)).slice(0, K).map(x => x.i);
  cache.set(p, { key, ideas, books: aff }); return ideas;
}
/** The books she dwells in most, nearest first. */
export const dwelling = (w: NativeCivilization, p: NativePerson, n = 3) => [...affinity(w, p)].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n).map(([id]) => BOOKS.find(b => b.id === id)!.title);
/** How she tends to tell, taken from the shelf: each rate blended over the books at her affinity. */
export function tellingForm(w: NativeCivilization, p: NativePerson): Form {
  const aff = affinity(w, p), at = (id: string) => aff.get(id)! ** 3, tot = BOOKS.reduce((a, b) => a + at(b.id), 0), out = {} as Form;
  for (const k of Object.keys(BOOKS[0]!.form) as (keyof Form)[]) out[k] = +(BOOKS.reduce((a, b) => a + b.form[k] * at(b.id), 0) / tot).toFixed(2);
  return out;
}
/** Ideas she holds that bear on the given English words (a focus or a member), strongest first: what she might reach for to say what a thing is like. */
export function ideasAbout(w: NativeCivilization, p: NativePerson, words: readonly string[], min = 2): { idea: Idea; shared: string[] }[] {
  const set = new Set(words);
  return heldIdeas(w, p).map(idea => ({ idea, shared: [idea.focal, ...idea.members.map(m => m[0])].filter(x => set.has(x)) })).filter(x => x.shared.length >= min).sort((a, b) => b.shared.length - a.shared.length || STRENGTH.get(b.idea)! - STRENGTH.get(a.idea)!);
}
