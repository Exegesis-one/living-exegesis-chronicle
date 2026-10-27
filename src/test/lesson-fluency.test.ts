import { describe, it, expect } from 'vitest';
import { beginAmnesiac } from '@/lib/amnesiac';
import { startLesson, lessonTurn } from '@/lib/instruction';

describe('lesson fluency', () => {
  it('answers a work question from craft, without echoing the word back', () => {
    const s = beginAmnesiac(() => 0.37, 0) as any;
    const c = s.characters[s.characters.length - 1];
    const { lesson } = startLesson(c);
    const r = lessonTurn(s, c.id, "what is vital to your work?", lesson);
    expect(r.lesson.domain).not.toBe('reason');
    expect(r.reply).not.toMatch(/driving at/);
  });
});

describe('lesson repair and recap', () => {
  const s = beginAmnesiac(() => 0.37, 0) as any;
  const c = s.characters[s.characters.length - 1];
  it('answers what the trade does concretely, and re-answers when told it missed', () => {
    let { lesson } = startLesson(c);
    const a = lessonTurn(s, c.id, 'What do you do best?', lesson);
    expect(a.reply).not.toMatch(/hands remember/);
    expect(a.learned).toBeUndefined();
    const b = lessonTurn(s, c.id, 'Not what I asked', a.lesson);
    expect(b.reply).toMatch(/you asked what do you do best/i);
    const r = lessonTurn(s, c.id, 'Read back through our conversation and tell me if it makes sense', b.lesson);
    expect(r.reply).toMatch(/You asked/);
  });
  it('never jumps two depths in one turn', () => {
    const { lesson } = startLesson(c);
    const r = lessonTurn(s, c.id, 'But what if the work changes? Why then?', { ...lesson, insight: 8 });
    expect(r.lesson.depth).toBeLessThanOrEqual(1);
  });
});
