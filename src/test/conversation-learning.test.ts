import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from '@/lib/amnesiac';
import { rng, getBook, getSentence, TOTAL_BOOKS } from '@/lib/library';
import { colloquyOf, ERA_TICKS } from '@/lib/colloquy';
import { exemplarFor, freshLearning, learnConversation, conversationUtility } from '@/lib/conversation-learning';
import { answerDialogue } from '@/lib/dialogue';

const state = beginAmnesiac(rng(7), 60);
const community = state.world?.communities.find(g => g.residents.length > 2);

describe('cooperative conversation learning', () => {
  it('does not reward repetitive empty conversation or hostility', () => {
    const empty = { turns: 3, grounded: 0, reciprocal: 0, repairs: 0, repetition: 2, hostile: false };
    expect(learnConversation(freshLearning(), 'inquire', empty, 4).reward).toBe(-1);
    expect(conversationUtility({ ...empty, grounded: 3, hostile: true })).toBe(-3);
  });
  it('gives adept speakers very high rewards for useful conversation', () => {
    const useful = { turns: 3, grounded: 2, reciprocal: 1, repairs: 1, repetition: 0, hostile: false };
    const plain = learnConversation(freshLearning(), 'repair', useful, 0);
    const adept = learnConversation(freshLearning(), 'repair', useful, 4);
    expect(plain.reward).toBe(3);
    expect(adept.reward).toBe(21);
    expect(adept.learning.openness).toBeGreaterThan(plain.learning.openness);
    expect(adept.learning.repairs).toBe(1);
  });
  it('uses authentic sayings from all six books, without inventing source passages', () => {
    const c = state.characters.find(person => person.entries.length > 0); if (!c) throw new Error('Missing pupil');
    const entry = c.entries[0]; if (!entry) throw new Error('Missing inscription');
    for (let book = 0; book < TOTAL_BOOKS; book++) {
      const source = { ...c, entries: [{ ...entry, field: 'Name' as const, value: 'Reader', citation: { text: '', cite: `${getBook(book).title} — source`, note: '' } }] };
      delete source.memory;
      const reading = exemplarFor(source, 0).reading;
      expect(reading.citation).toBeDefined();
      const citation = reading.citation;
      const address = citation?.cite.match(/folio (\d+) ¶(\d+) s\.(\d+)/);
      if (!citation || !address) throw new Error('Missing source address');
      expect(getSentence(getBook(book), Number(address[1]), Number(address[2]), Number(address[3]))).toBe(citation.text);
    }
  });
  it('runs starter inquiries and accumulates experience beyond the old eight-era window', () => {
    if (!community) throw new Error('Missing community');
    const col = colloquyOf(state, community.id);
    expect(col?.exchanges.filter(x => x.exemplar).length).toBe(community.residents.length * 3);
    expect(col?.exchanges.some(x => x.exemplar && x.success)).toBe(true);
    if (!state.world) throw new Error('Missing world');
    const later = { ...state, world: { ...state.world, ticks: state.world.ticks + ERA_TICKS * 10 } };
    const next = colloquyOf(later, community.id);
    for (const id of community.residents) expect(next?.talkers[id]?.talks).toBe((col?.talkers[id]?.talks ?? 0) + 10);
    expect(colloquyOf(JSON.parse(JSON.stringify(state)), community.id)).toEqual(col);
  });
  it('isolates simulation from saved player conversations', () => {
    const c = state.characters[0]; if (!c) throw new Error('Missing resident');
    const answer = answerDialogue(state, c, 'What do you remember?', '', undefined, { kind: 'ambient' }, { simulation: true });
    const contaminated = { ...c, recollections: [{ withId: 'player', tick: 0, cite: '', stance: 'asked' as const, text: 'A player visit', conversation: answer.memory }] };
    expect(answerDialogue(state, contaminated, 'Why?', '', undefined, { kind: 'ambient' }, { simulation: true }).memory.turns).toBe(1);
  });
});