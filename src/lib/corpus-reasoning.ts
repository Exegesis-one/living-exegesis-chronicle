// Corpus reasoning: each of the six bundled books is a way of reasoning a resident inherits.
// A heritage supplies a plain-spoken maxim plus a real cited sentence from that book, used as a
// *reason* (how someone weighs a claim), never as historical evidence. Pure, offline, deterministic.
import corpus from './corpus/books.json';
import { cite, getBook, hash } from './library';
import type { CharacterCard, Citation } from './amnesiac';

export type Heritage = 'urn' | 'melancholy' | 'leviathan' | 'contraries' | 'preacher' | 'refusal';
export interface HeritageView { id: Heritage; book: number; label: string; worldview: string; cue: RegExp; maxims: string[] }

/** Indexed by corpus book id (see books.json order). */
export const HERITAGES: HeritageView[] = [
  { id: 'urn', book: 0, label: 'the urn-keepers', worldview: 'nothing we build outlasts forgetting, so honour what is left',
    cue: /\b(time|forgot|oblivion|memory|ashes|urn|monument|name)\w*/i,
    maxims: ['Whatever we decide will be forgotten faster than we think, so decide it in a way the dead would not be ashamed of.', 'Names wear off stones. Keep the account honest while someone still remembers it.', 'Pride in what we build is the shortest-lived thing about it.'] },
  { id: 'melancholy', book: 1, label: 'the brooders', worldview: 'most harm comes from minds that are idle, sick or afraid',
    cue: /\b(melanchol|idle|fear|sorrow|grief|cure|mind|passion)\w*/i,
    maxims: ['Half of this quarrel is fear and idleness talking. Give the hands work and the temper cools.', 'A sick mind sees thieves everywhere. Ask whether we are afraid before we ask who is guilty.', 'Sorrow wants someone to blame. That does not make the someone guilty.'] },
  { id: 'leviathan', book: 2, label: 'the whalers', worldview: 'the world is vast and indifferent; you take what you need from it or it takes you',
    cue: /\b(sea|whale|chase|fate|vengeance|strike|hunt|ocean)\w*/i,
    maxims: ['The sea does not care who is in the right. Whoever holds the line keeps the catch.', 'Waiting politely for a share is how you starve. You go out and take it.', 'Fate sets the course; a person decides only how hard to pull.'] },
  { id: 'contraries', book: 3, label: 'the contraries', worldview: 'every rule hides a cage, and innocence turns bitter under it',
    cue: /\b(chain|weep|free|joy|child|tyger|curse|law)\w*/i,
    maxims: ['Every rule someone hands down is a fence around somebody else.', 'Without contraries there is no progress. Let the quarrel run until it changes something.', 'What the comfortable call order, the hungry call chains.'] },
  { id: 'preacher', book: 4, label: 'the preachers', worldview: 'all toil is vanity; there is a season for each thing and nothing new under the sun',
    cue: /\b(vanity|season|labour|toil|sun|wisdom|time|wind)\w*/i,
    maxims: ['This has happened before and it will happen again. Settle it for this season, not forever.', 'All this toil to gather, and someone else will spend it. Share it while it is still worth something.', 'There is a time to tear and a time to sew. Ask which time this is.'] },
  { id: 'refusal', book: 5, label: 'the refusers', worldview: 'a person may simply refuse, and appearances from a distance deceive',
    cue: /\b(prefer|refus|distance|appear|wall|silen|stranger|deceiv)\w*/i,
    maxims: ['I would prefer not to. Nobody can make a person agree just by asking louder.', 'From a distance every neighbour looks content. Go closer before you judge.', 'Quiet refusal is still an answer, and sometimes the only honest one.'] },
];

const byTitle = new Map(HERITAGES.map(h => [corpus[h.book]?.title ?? '', h]));
/** A resident's heritage follows the book that formed their first memory, else their identity. */
export function heritageOf(c: CharacterCard): HeritageView {
  const source = c.memory?.citation.cite ?? c.entries[0]?.citation?.cite ?? '';
  for (const [title, h] of byTitle) if (title && source.startsWith(title)) return h;
  return HERITAGES[hash(`${c.id}#heritage`) % HERITAGES.length]!;
}

const cache = new Map<Heritage, Citation[]>();
function sayings(h: HeritageView): Citation[] {
  const hit = cache.get(h.id);
  if (hit) return hit;
  const book = getBook(h.book), out: Citation[] = [];
  (corpus[h.book]?.paragraphs ?? []).forEach((para, i) => {
    const sentences = para.match(/[^.!?]+(?:[.!?]+[”’"']*|$)/g)?.map(x => x.trim()) ?? [];
    sentences.forEach((text, j) => {
      if (text.length < 40 || text.length > 220 || !h.cue.test(text)) return;
      const address = { book, page: Math.floor(i / 4) + 1, paragraph: i % 4 + 1, sentence: j + 1 };
      out.push({ text, cite: cite(address), note: `A saying of ${h.label}.` });
    });
  });
  cache.set(h.id, out);
  return out;
}

export interface Precedent { heritage: Heritage; label: string; maxim: string; citation?: Citation }
/** How this person reasons about a concern: their heritage's maxim, backed by a real line of its book. */
export function precedentFor(c: CharacterCard, concern: string): Precedent {
  const h = heritageOf(c), seed = hash(`${c.id}:${concern}:precedent`);
  const words = concern.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  const pool = sayings(h);
  const near = pool.filter(p => words.some(w => p.text.toLowerCase().includes(w)));
  const pickFrom = near.length ? near : pool;
  const citation = pickFrom[(seed >>> 3) % Math.max(1, pickFrom.length)];
  return { heritage: h.id, label: h.label, maxim: h.maxims[seed % h.maxims.length] ?? h.maxims[0]!, ...(citation ? { citation } : {}) };
}
