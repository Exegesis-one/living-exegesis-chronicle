import { describe, expect, it } from 'vitest';
import { awaken, beginAmnesiac } from '@/lib/amnesiac';
import { answerDialogue } from '@/lib/dialogue';
import { pursuitMove, pursuitReply } from '@/lib/pursuit';
import { personaOf } from '@/lib/persona';

const seq = (...xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]!; };
describe('residents pursue their stated aim', () => {
  const s = awaken(beginAmnesiac(seq(0.1, 0.3, 0.7), 60), 'Crard', 'n', 'm');
  const c = s.characters.find(x => x.communityId)!;
  it('reads replies to an aim', () => {
    expect(pursuitMove('I think I can')).toBe('accept');
    expect(pursuitMove('how can I help?')).toBe('how');
    expect(pursuitMove('no, sorry')).toBe('refuse');
  });
  it('does not mistake an unrelated question or tentative answer for a promise', () => {
    expect(pursuitMove('yes, but what is your work?')).toBeUndefined();
    expect(pursuitMove('I went fishing yesterday')).toBeUndefined();
    expect(pursuitMove('Why is the sky blue?')).toBeUndefined();
    expect(pursuitMove('maybe')).toBeUndefined();
  });
  it('does not settle a task on an unverified completion report', () => {
    const reply = pursuitReply(s, c, 'I did it', 2);
    expect(reply?.stage).toBe(2);
    expect(reply?.body).toMatch(/check/);
    expect(reply?.body).not.toMatch(/owe you|not forget/);
  });
  it('remembers what they asked for across turns', () => {
    const a = answerDialogue(s, c, 'what do you want?', '');
    expect(a.body).toContain(personaOf(s, c).want);
    expect(a.memory.thread?.kind).toBe('agenda');
    const b = answerDialogue(s, c, 'I think I can', '', a.memory);
    expect(b.intent).toBe('agenda');
    expect(b.body).not.toMatch(/^“Think\?/);
    const d = answerDialogue(s, c, 'yes, I will', '', b.memory);
    expect(d.memory.thread?.id).toMatch(/2$/);
  });
  it('steers back once when the stranger drifts', () => {
    const a = answerDialogue(s, c, 'what do you want?', '');
    const b = answerDialogue(s, c, 'what do you own?', '', a.memory);
    expect(b.body).toMatch(/will you help/);
  });
  it('does not word-associate on "makes"', () => {
    expect(answerDialogue(s, c, 'what makes you important?', '').body).not.toMatch(/Makes\?/);
  });
});
