import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from '@/lib/amnesiac';
import { educatedReply, schoolingOf, DOMAINS } from '@/lib/education';
import { openReply } from '@/lib/open-sentence';
import { mindOf } from '@/lib/mind';

const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const s = beginAmnesiac(rng(7), 60);

describe('foundational education', () => {
  it('schools every resident in all eight domains with a question to a teacher', () => {
    for (const c of s.characters) {
      const sch = schoolingOf(s, c);
      expect(sch.lessons.map(l => l.domain).sort()).toEqual(Object.keys(DOMAINS).sort());
      expect(sch.lessons.every(l => l.question.length > 0)).toBe(true);
      expect(sch.passions.length).toBeGreaterThanOrEqual(1);
      expect(sch.passions.length).toBeLessThanOrEqual(2);
    }
  });
  it('gives every resident an opinion on cats, kings and death regardless of trade', () => {
    for (const c of s.characters.slice(0, 10)) for (const q of ['what do you think of cats?', 'is the king just?', 'what happens after death?'])
      expect(educatedReply(s, c, q)).toBeTruthy();
  });
  it('open replies no longer dismiss a subject as outside the trade', () => {
    const c = s.characters[1]!;
    expect(openReply(s, c, mindOf(s, c), 'what about the moon?').join(' ')).not.toMatch(/not something a .* thinks on/);
  });
  it('is deterministic', () => {
    const c = s.characters[2]!;
    expect(educatedReply(s, c, 'tell me about money')).toBe(educatedReply(s, c, 'tell me about money'));
  });
});
