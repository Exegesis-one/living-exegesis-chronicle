import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { parseSpeech, answerDialogue, type ConversationMemory } from '../lib/dialogue';
import { mindOf } from '../lib/mind';

const s = beginAmnesiac(rng(7));
const c = s.characters.find(x => x.communityId)!;

describe('conversation operating system', () => {
  it('classifies utterances by shape into universal acts', () => {
    expect(parseSpeech('hey you').act).toBe('greeting');
    expect(parseSpeech('I want to know you better.').act).toBe('curiosity');
    expect(parseSpeech('I want to sell you garlic').act).toBe('trade');
    expect(parseSpeech('Do you have brain problems?').act).toBe('insult');
    expect(parseSpeech("you're wrong").act).toBe('challenge');
    expect(parseSpeech('can I buy fish?').act).toBe('trade');
  });
  it('beliefs are supported by the character\'s own memories', () => {
    const m = mindOf(s, c);
    expect(m.beliefs.length).toBeGreaterThan(0);
    for (const id of m.beliefs[0]!.support) expect(m.memories.some(x => x.id === id)).toBe(true);
  });
  it('never answers with an error-style echo, and follow-ups stay on the thread', () => {
    let mem: ConversationMemory | undefined;
    const said: string[] = [];
    for (const q of ['hey you', 'I want to know you better.', 'tell me about your childhood', 'what did the child say?', 'Do you have brain problems?', 'I want to sell you garlic', 'Can penguins time travel through sandwiches?']) {
      const r = answerDialogue(s, c, q, 'Lore.', mem);
      if (q === 'what did the child say?') expect(r.memory.thread?.kind).toBe('memory');
      expect(r.body).not.toMatch(/I do not know what you mean|cannot establish a cause/);
      said.push(r.body); mem = r.memory;
    }
    expect(new Set(said).size).toBe(said.length);
  });
});
