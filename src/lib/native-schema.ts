// The shapes of telling she has taken from reading, and the shape of what she is telling. A book's narrative schemas are arcs of moves
// across its scenes (a harm, then a warning; a harm, then a wrong; a harm, a wrong, then a deed), how much more often the text has each
// than the same scenes shuffled, and what the scenes that hold it keep company with (scripts/build-reading.ts). Her own story is read the
// same way: each beat's move comes from the same keyword rules the books were read with, plus what kind of beat it is, taken in the order
// it happened. If it has one of the arcs, she can say it goes the way some tellings go (in plain words, not from any book), and if the
// words that keep company with that arc in a book she dwells in are words of her own story, say so. Which schema she reaches for is
// weighted by how near the book is to her (native-reading.ts affinity) and how much the book favours the arc. Deterministic; read-time.
import reading from './corpus/reading.json';
import type { NativeCivilization, NativePerson } from './native-civilization';
import { beatsOf, type Beat as Move } from './story-shapes';
import { affinity } from './native-reading';
import { lensOf } from './native-inner';
import { lemma } from './lexicon';

export type Arc = 'cautionary' | 'villain' | 'full' | 'quest' | 'homecoming';
export interface Schema { book: string; arc: Arc; n: number; lift: number; company: readonly (readonly [string, number, number])[] }
const SCHEMAS: Schema[] = (reading as unknown as { id: string; schemas: Omit<Schema, 'book'>[] }[]).flatMap(b => b.schemas.map(s => ({ ...s, book: b.id })));
/** What each kind of beat is, in the moves the books were read with (the words of the beat add to this). */
const KIND_MOVE: Record<string, Move> = { harm: 'harm', fear: 'harm', grudge: 'wrong', theirs: 'wrong', fed: 'deed', taught: 'deed', trouble: 'warning', seek: 'quest', journey: 'quest', home: 'return' };
export interface Beaty { kind: string; text: string; tick: number; ord?: number }
/** The moves of a story, in the order it is told (the books' scenes were read in telling order too). */
export function movesOf(beats: readonly Beaty[]): Move[][] {
  // A death of old age is no harm done to anyone; the books' keyword reading would count the word "dead" all the same.
  return beats.map(b => { const m = new Set<Move>(beatsOf(b.text)); if (/old age/.test(b.text)) m.delete('harm'); const k = KIND_MOVE[b.kind]; if (k) m.add(k); return [...m]; });
}
const SPAN = 4;
/** Which arcs the sequence holds (each as it is counted in the books). */
export function arcsIn(moves: Move[][]): Arc[] {
  const has = (i: number, m: Move) => moves[i]!.includes(m), after = (i: number, m: Move, from = i) => { for (let j = from + 1; j < moves.length && j <= from + SPAN; j++) if (has(j, m)) return j; return -1; };
  const out = new Set<Arc>();
  moves.forEach((_, i) => { if (has(i, 'quest') && after(i, 'deed') >= 0) out.add('quest'); if (!has(i, 'harm')) return; if (after(i, 'return') >= 0) out.add('homecoming'); if (after(i, 'warning') >= 0) out.add('cautionary'); const wr = after(i, 'wrong'); if (wr >= 0) { out.add('villain'); if (after(wr, 'deed') >= 0) out.add('full'); } });
  return [...out];
}
export const ARC_SAY: Record<Arc, string> = { cautionary: 'someone is hurt, and a warning comes of it', villain: 'a harm is done, and then a wrong', full: 'a harm, then a wrong, and then a deed that answers it', quest: 'someone sets out, and a deed comes of the going', homecoming: 'a harm, and then a mending or a return' };
export interface Like { arc: Arc; schema: Schema; shared: string[] }
/** The schema she holds that her story has the shape of, and the words of her story that keep company with it there. */
export function likeTale(w: NativeCivilization, p: NativePerson, beats: readonly Beaty[]): Like | undefined {
  const arcs = arcsIn(movesOf(beats)); if (!arcs.length) return undefined;
  const aff = affinity(w, p), lens = lensOf(w, p), mine = new Set((beats.map(b => b.text).join(' ').toLowerCase().match(/[a-z]+/g) ?? []).map(t => lemma(t) ?? t));
  let best: (Like & { s: number }) | undefined;
  for (const sc of SCHEMAS) {
    if (!arcs.includes(sc.arc) || sc.lift <= 1.05 || sc.n < 3) continue; // a book that does not favour the arc has not taught it
    const shared = sc.company.filter(c => c[1] >= 3).map(c => c[0]).filter(x => mine.has(x)), s = aff.get(sc.book)! * (sc.lift - 1) * (1 + shared.length) * (sc.arc === 'full' ? 1.2 : 1);
    if (!best || s > best.s) best = { arc: sc.arc, schema: sc, shared, s };
  }
  if (!best || best.s < 0.12 - 0.08 * (lens.openness - 0.5)) return undefined; // the open recognise a shape sooner
  return { arc: best.arc, schema: best.schema, shared: best.shared };
}
