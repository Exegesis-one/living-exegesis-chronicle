import { describe, expect, it } from 'vitest';
import { awaken, awakeningDraft, beginAmnesiac } from '@/lib/amnesiac';
import { rng } from '@/lib/library';
import { familyRecognition, kinAge } from '@/lib/kinship';
import { figureFor } from '@/lib/portrait';
import { capacitiesOf } from '@/lib/niche';
import { characterReading, generationText } from '@/lib/recursive-reading';
import { codexCitation } from '@/lib/codex';
import { compressBook, decodeBook } from '@/lib/book-save';
import { answerDialogue } from '@/lib/dialogue';

const s = beginAmnesiac(rng(7));
const hero = s.characters[0];
if (!hero) throw new Error('Missing protagonist');
const text = generationText(characterReading(s, hero), '');

describe('family-grounded awakening', () => {
  it('uses an existing adult birth with actual parents and genetic provenance', () => {
    expect(kinAge(hero, s)).toBeGreaterThanOrEqual(18);
    expect(hero.kin?.parents).toHaveLength(2);
    expect(Object.keys(hero.kin?.features ?? {})).toHaveLength(8);
    for (const id of hero.kin?.parents ?? []) expect(s.characters.some(c => c.id === id)).toBe(true);
    expect(s.world?.events?.some(e => e.id === `birth-${hero.id}`)).toBe(true);
    expect(s.world?.communities.some(g => g.residents.includes(hero.id))).toBe(false);
  });
  it('keeps inherited capacities and body through editing and save/reload', () => {
    const draft = awakeningDraft(text, 0, s);
    const woke = awaken(s, 'Edited Name', draft.note, draft.memory);
    const loaded = decodeBook(compressBook(woke));
    expect(loaded?.characters[0]?.kin).toEqual(hero.kin);
    const person = loaded?.characters[0];
    if (!person) throw new Error('Save did not restore protagonist');
    expect(figureFor(person)).toEqual(figureFor(hero));
    expect(capacitiesOf(person)).toEqual(capacitiesOf(hero));
    expect(person.memory?.text).toBe(draft.memory);
  });
  it('recognises only recorded family, in real dialogue as well as the graph', () => {
    const parent = s.characters.find(c => c.id === hero.kin?.parents?.[0]);
    if (!parent) throw new Error('No parent');
    expect(familyRecognition(s, parent, hero)).toContain('my child');
    expect(answerDialogue(s, parent, 'Hello', '').body).toContain('my child');
    expect(familyRecognition(s, { id: 'unrelated', entries: [], kin: { lineage: hero.kin?.lineage ?? '', generation: 0, sex: 'm' } }, hero)).toBeUndefined();
  });
  it('varies local drafts without changing the inherited person', () => {
    const drafts = Array.from({ length: 5 }, (_, i) => awakeningDraft(text, i, s));
    expect(new Set(drafts.map(d => d.name)).size).toBeGreaterThan(1);
    expect(drafts[0]?.note).toContain(hero.kin?.lineage);
    expect(new Set(drafts.map(d => d.memory)).size).toBeGreaterThan(1);
  });
  it('keeps original citation coordinates behind local codex labels', () => {
    const cite = s.current?.cite ?? '';
    expect(codexCitation(s, cite)).toContain('codex');
    expect(codexCitation(s, cite).split('folio ')[1]).toBe(cite.split('folio ')[1]);
    expect(s.current?.cite).toBe(cite);
  });
});