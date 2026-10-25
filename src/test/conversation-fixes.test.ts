import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from '@/lib/amnesiac';
import { rng } from '@/lib/library';
import { parseSpeech, answerDialogue } from '@/lib/dialogue';

const s = beginAmnesiac(rng(7));
const c = s.characters.find(x => x.communityId)!;
const trade = [...c.entries].reverse().find(e => e.field === 'Occupation')!.value.toLowerCase();
const head = trade.split(/\s+/)[0]!;

describe('conversation fixes', () => {
  it('hears sensory insults as insults, not dictionary lookups', () => {
    expect(parseSpeech('you smell bad').act).toBe('insult');
    expect(parseSpeech('you stink').act).toBe('insult');
    const a = answerDialogue(s, c, 'you smell bad', '');
    expect(a.intent).toBe('insult');
    expect(a.body).not.toMatch(/wanting good qualities/);
  });
  it('owns assertions about its own trade', () => {
    const a = answerDialogue(s, c, `you are a ${trade} though`, '');
    expect(a.body).toMatch(/That I am/);
    expect(a.body).not.toMatch(/don't see many/);
  });
  it('answers preference questions about its own trade personally', () => {
    const a = answerDialogue(s, c, `do you like ${head}s?`, '');
    expect(a.body).not.toMatch(/don't see many/);
  });
  it('stands by a prior claim when the player agrees emphatically', () => {
    const a = answerDialogue(s, c, 'what do you remember?', '');
    const b = answerDialogue(s, c, 'yes you do', '', a.memory);
    expect(b.body).toMatch(/stand by it/);
    expect(b.body).not.toMatch(/Don't agree too quickly/);
  });
});
