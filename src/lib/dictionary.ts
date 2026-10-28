// Historical lexical knowledge, not proof of possessions, memories or local existence.
import data from './corpus/dictionary.json';
import type { Category } from './ontology';

export interface DictionaryEntry { word: string; category?: Category; gloss: string; cite: string }
const entries: Record<string, (string | null)[]> = data;
const categories = new Set<string>(['clothing', 'food', 'weather', 'animals', 'trees', 'buildings', 'occupations', 'tools', 'family', 'geography']);
export const DICTIONARY_CITE = "Webster's Revised Unabridged Dictionary (1913)";

/** British spellings Webster 1913 lacks, mapped to its American headword. */
const SPELLING: Record<string, string> = { councillor: 'councilor', councillors: 'councilor', neighbour: 'neighbor', harbour: 'harbor', labour: 'labor', honour: 'honor', axe: 'ax', grey: 'gray', plough: 'plow', defence: 'defense', judgement: 'judgment' };
/** The full Webster lexicon registers itself once loaded (lexicon.ts), so every headword can be defined. */
let fallback: ((word: string) => { word: string; gloss: string } | undefined) | undefined;
export function setDictionaryFallback(f: typeof fallback) { fallback = f; }

export function dictionaryEntry(input: string): DictionaryEntry | undefined {
  const raw = input.toLowerCase().trim();
  const word = Object.hasOwn(SPELLING, raw) ? SPELLING[raw]! : raw;
  const candidates = [word, word === 'children' ? 'child' : word === 'geese' ? 'goose' : word === 'mice' ? 'mouse' : '',
    word.endsWith('ies') ? word.slice(0, -3) + 'y' : '',
    word.endsWith('es') ? word.slice(0, -2) : '', word.endsWith('s') ? word.slice(0, -1) : ''];
  for (const key of candidates) {
    const entry = Object.hasOwn(entries, key) ? entries[key] : undefined;
    const gloss = entry?.[1], category = entry?.[0];
    if (typeof gloss === 'string') return { word: key, ...(typeof category === 'string' && categories.has(category) ? { category: category as Category } : {}), gloss, cite: `${DICTIONARY_CITE}, “${key}”` };
  }
  const full = /^[a-z]{2,}$/.test(word) ? fallback?.(word) : undefined;
  if (full && full.gloss) return { word: full.word, gloss: full.gloss.replace(/[.\s]*$/, '.'), cite: `${DICTIONARY_CITE}, “${full.word}”` };
  return undefined;
}

export function dictionaryConcepts(): DictionaryEntry[] {
  return Object.keys(entries).flatMap(word => {
    const entry = dictionaryEntry(word);
    return entry?.category ? [entry] : [];
  });
}

/** Explicit lexical questions do not inherit a previous autobiographical thread. */
export function definitionAsked(text: string): DictionaryEntry | undefined {
  const word = text.toLowerCase().trim().match(/^(?:what (?:is|are) (?:a |an |the )?|define |what does (?:the word )?|what do you mean by )(?:["“'])?([a-z]+)(?:["”'])?(?: mean)?[?.!]*$/)?.[1];
  return word ? dictionaryEntry(word) : undefined;
}