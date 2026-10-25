// Historical lexical knowledge, not proof of possessions, memories or local existence.
import data from './corpus/dictionary.json';
import type { Category } from './ontology';

export interface DictionaryEntry { word: string; category?: Category; gloss: string; cite: string }
const entries = data as Record<string, [Category | null, string]>;
export const DICTIONARY_CITE = "Webster's Revised Unabridged Dictionary (1913)";

export function dictionaryEntry(input: string): DictionaryEntry | undefined {
  const word = input.toLowerCase().trim();
  const candidates = [word, word === 'children' ? 'child' : word === 'geese' ? 'goose' : word === 'mice' ? 'mouse' : '',
    word.endsWith('ies') ? word.slice(0, -3) + 'y' : '',
    word.endsWith('es') ? word.slice(0, -2) : '', word.endsWith('s') ? word.slice(0, -1) : ''];
  for (const key of candidates) {
    const entry = Object.hasOwn(entries, key) ? entries[key] : undefined;
    if (entry) return { word: key, category: entry[0] ?? undefined, gloss: entry[1], cite: `${DICTIONARY_CITE}, “${key}”` };
  }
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