import { describe, expect, it } from 'vitest';
import { beginAmnesiac, growLivingAtlas, type AmnesiacState } from '@/lib/amnesiac';
import { rng } from '@/lib/library';
import { philosophyLine, thinkerOf, THINKERS } from '@/lib/philosophy';
import { intentOf, rubricReply } from '@/lib/rubric';

const grown = (n: number) => { let s: AmnesiacState = beginAmnesiac(rng(7)); for (let i = 0; i < n; i++) s = growLivingAtlas(s); return s; };

describe('folk philosophy corpus', () => {
  it('includes Leibniz among the six schools', () => {
    expect(THINKERS).toContain('leibniz');
    expect(THINKERS).toHaveLength(6);
  });
  it('a character’s school is deterministic and drive-leaning', () => {
    const s = grown(40); const c = s.characters.find(x => x.communityId)!;
    expect(thinkerOf(c)).toBe(thinkerOf(c));
    expect(THINKERS).toContain(thinkerOf(c));
  });
  it('every situation yields a non-empty contemporary line', () => {
    const s = grown(40); const c = s.characters.find(x => x.communityId)!;
    for (const sit of ['doubt', 'cause', 'belief', 'self', 'world', 'pressed'] as const)
      expect(philosophyLine(c, sit).length).toBeGreaterThan(10);
  });
  it('challenging a memory gets a reasoned defense, not a repeated recital', () => {
    const s = grown(40); const c = s.characters.find(x => x.communityId)!;
    expect(intentOf('That never happened')).toBe('doubt');
    const a = rubricReply(s, c, 'That never happened').reply;
    const b = rubricReply(s, c, 'That never happened', 'doubt').reply;
    expect(a).not.toBe(b);
  });
  it('pressing the same topic escalates instead of looping', () => {
    const s = grown(40); const c = s.characters.find(x => x.communityId)!;
    const first = rubricReply(s, c, 'why is that?').reply;
    const again = rubricReply(s, c, 'why is that?', 'origin').reply;
    expect(again).not.toBe(first);
  });
});
