import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { installLexicon } from '../lib/lexicon';
import { definitionAsked, dictionaryEntry } from '../lib/dictionary';
import { conceptsMentioned } from '../lib/ontology';

describe('civic vocabulary', () => {
  it('defines words only the full lexicon knows', () => {
    const letters: Record<string, any> = {};
    for (const ch of 'abcdefghijklmnopqrstuvwxyz') letters[ch] = JSON.parse(readFileSync(`public/lexicon/${ch}.json`, 'utf8'));
    installLexicon({ letters, usage: {}, britannica: {} });
    console.log(dictionaryEntry('mayor'), definitionAsked('what is a mayor?'));
    expect(definitionAsked('what is a mayor?')?.gloss).toContain('magistrate');
    expect(dictionaryEntry('councillor')?.word).toBe('councilor');
    expect(dictionaryEntry('constables')?.word).toBe('constable');
  });
  it('recognises mayor in ordinary speech', () => {
    expect(conceptsMentioned('who is the mayor here?').map(c => c.word)).toContain('mayor');
  });
});
