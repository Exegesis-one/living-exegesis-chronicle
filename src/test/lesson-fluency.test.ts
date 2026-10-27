import { describe, it, expect } from 'vitest';
import { beginAmnesiac } from '@/lib/amnesiac';
import { startLesson, lessonTurn } from '@/lib/instruction';

describe('lesson fluency', () => {
  it('answers a work question from craft, without echoing the word back', () => {
    const s = beginAmnesiac('lesson-fluency') as any;
    const c = s.characters[s.characters.length - 1];
    const { lesson } = startLesson(c);
    const r = lessonTurn(s, c.id, "what is vital to your work?", lesson);
    expect(r.lesson.domain).not.toBe('reason');
    expect(r.reply).not.toMatch(/driving at/);
  });
});
