import { describe, expect, it } from 'vitest';
import { definitionAsked, dictionaryConcepts, dictionaryEntry } from '../lib/dictionary';
import { categoryOf, conceptsMentioned } from '../lib/ontology';
import { beginAmnesiac } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { answerDialogue, type ConversationMemory } from '../lib/dialogue';
import { openDispute, askOwnQuestion } from '../lib/dispute';
import { councilRound, openCouncil } from '../lib/council';

const state = beginAmnesiac(rng(7));
const resident = state.characters.find(c => c.communityId && c.questions?.length);
if (!resident) throw new Error('Expected a resident with a question');

describe('public-domain dictionary knowledge', () => {
  it('bundles thousands of categorized definitions with historical provenance', () => {
    expect(dictionaryConcepts().length).toBeGreaterThan(2500);
    expect(dictionaryEntry('awl')).toMatchObject({ category: 'tools', gloss: 'A pointed instrument for piercing small holes, as in leather or wood.' });
    expect(dictionaryEntry('awl')?.cite).toContain('1913');
    expect(dictionaryEntry('sandwich')?.category).toBe('food');
    expect(dictionaryEntry('cooper')?.category).toBe('occupations');
  });
  it('recognizes new words and plurals without treating abstract vocabulary as an object', () => {
    expect(categoryOf('bodkins')).toBe('tools');
    expect(conceptsMentioned('Do you have a bodkin?')).toContainEqual({ word: 'bodkin', category: 'tools' });
    expect(dictionaryEntry('love')?.category).toBeUndefined();
    expect(dictionaryEntry('love')?.gloss).toContain('attachment');
    expect(dictionaryEntry('notarealword')).toBeUndefined();
    expect(dictionaryEntry('constructor')).toBeUndefined();
    expect(definitionAsked('what is an awl?')?.word).toBe('awl');
    expect(definitionAsked('what does awl mean?')?.word).toBe('awl');
  });
  it('answers explicit definitions instead of extending a previous memory thread', () => {
    const previous = answerDialogue(state, resident, 'what do you remember?', '').memory;
    for (const question of ['What is a bodkin?', 'Define awl', 'What does sandwich mean?']) {
      const answer = answerDialogue(state, resident, question, '', previous);
      expect(answer.intent).toBe('definition');
      expect(answer.memory.fact?.topic).toBe('definition');
      expect(answer.memory.fact?.source).toBe('heard');
      expect(answer.memory.fact?.cite).toContain('1913');
      expect(answer.memory.thread).toBeUndefined();
    }
  });
  it('lexical recognition never fabricates owned garments or tools', () => {
    const empty = { ...state, items: (state.items ?? []).filter(i => i.owner.kind !== 'character' || i.owner.id !== resident.id) };
    const before = JSON.stringify(empty);
    const answer = answerDialogue(empty, resident, 'Do you have a bodkin?', '');
    expect(answer.intent).toBe('common');
    expect(answer.body).toContain("I've no bodkin in my belongings");
    const shirt = answerDialogue(empty, resident, 'Do you have a shirt?', '');
    expect(shirt.body).toContain('No shirt among the garments I can account for');
    expect(JSON.stringify(empty)).toBe(before);
  });
  it('new concrete nouns do not override social offers or declarations', () => {
    const offer = answerDialogue(state, resident, 'I have a bodkin for you', '');
    expect(offer.intent).toBe('offer');
    expect(offer.memory.social?.move?.status).toBe('offered');
    const declaration = answerDialogue(state, resident, 'I declare this bodkin mine', '');
    expect(declaration.memory.social?.move?.awaiting).toBe('authority');
  });
  it('visits and councils retain dictionary provenance across saved conversations', () => {
    const visit = askOwnQuestion(state, resident.id, 'What is an awl?');
    const saved = JSON.parse(JSON.stringify(visit.state)) as typeof state;
    const memory = saved.characters.find(c => c.id === resident.id)?.recollections?.at(-1)?.conversation as ConversationMemory | undefined;
    expect(memory?.fact?.cite).toContain('1913');
    const question = resident.questions?.[0];
    if (!question) throw new Error('Expected a dispute');
    const dispute = openDispute(saved, resident.id, question.id);
    if (!dispute) throw new Error('Expected a dispute');
    const round = councilRound(saved, dispute, openCouncil(dispute), 'ask', 'What is a bodkin?', resident.id);
    expect(round.conversations?.[resident.id]?.fact?.topic).toBe('definition');
    expect(round.conversations?.[resident.id]?.fact?.cite).toContain('1913');
  });
});