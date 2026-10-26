import { describe, expect, it } from 'vitest';
import { awaken, beginAmnesiac } from '@/lib/amnesiac';
import { answerDialogue, type ConversationMemory } from '@/lib/dialogue';
import { moveOf } from '@/lib/discourse';

const seq = (...xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]!; };
const world = () => awaken(beginAmnesiac(seq(0.1, 0.3, 0.7), 60), 'Crard', 'n', 'm');
const talk = (lines: string[], who = 0) => {
  const s = world(), c = s.characters.filter(x => x.communityId)[who]!;
  let mem: ConversationMemory | undefined; const out: string[] = [];
  for (const l of lines) { const r = answerDialogue(s, c, l, 'lore', mem); mem = r.memory; out.push(r.body); }
  return out;
};

describe('persona depth', () => {
  it('classifies the Sango moves', () => {
    expect(moveOf('sorry')).toBe('apology');
    expect(moveOf('how about a back rub?')).toBe('everyday-offer');
    expect(moveOf("I didn't ask")).toBe('correction');
    expect(moveOf('What story do you know')).toBe('story');
    expect(moveOf("I didn't. I asked about a story")).toBe('correction');
    expect(moveOf('Do you have a problem')).toBe('challenge');
    expect(moveOf('Life is not all about work')).toBe('remark');
  });
  it('replays the Sango transcript with fitting, non-repeating answers', () => {
    const out = talk(['sorry', 'I can give you something', 'how about a back rub?', 'Life is not all about work', "I didn't ask", 'What story do you know', "I didn't. I asked about a story", 'Do you have a problem']);
    for (const o of out) { expect(o).not.toMatch(/a large shallow vat|What makes you ask\?/); }
    expect(new Set(out).size).toBe(out.length);
    expect(out[2]).toMatch(/back|hands|shoulder/i);
    expect(out[5]!.length).toBeGreaterThan(60);
    expect(out[7]).not.toMatch(/lived experience/);
  });
  it('different residents answer the same questions differently', () => {
    const qs = ['how are you', 'what do you want?', 'tell me a story', 'what is it like being a ' + 'worker'];
    const answers = [0, 1, 2, 3, 4].map(i => talk(qs, i).join(' | '));
    expect(new Set(answers).size).toBe(answers.length);
  });
});
