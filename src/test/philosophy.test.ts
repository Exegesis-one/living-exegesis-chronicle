import { describe, expect, it } from 'vitest';
import { beginAmnesiac, growLivingAtlas, type AmnesiacState } from '@/lib/amnesiac';
import { rng } from '@/lib/library';
import { philosophyLine, thinkerOf, THINKERS } from '@/lib/philosophy';
import { askOwnQuestion } from '@/lib/dispute';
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
    const a = askOwnQuestion(s, c.id, 'That never happened');
    const b = askOwnQuestion(a.state, c.id, 'That never happened');
    expect(a.reply).not.toBe(b.reply);
    expect(b.reply).not.toMatch(/can only tell you/);
  });
  it('an unsupported press remains at a stable evidence boundary', () => {
    const s = grown(40); const c = s.characters.find(x => x.communityId)!;
    const first = askOwnQuestion(s, c.id, 'why is that?');
    const again = askOwnQuestion(first.state, c.id, 'why is that?');
    const memory = again.state.characters.find(x => x.id === c.id)?.recollections?.at(-1)?.conversation;
    expect(memory?.attention?.exhausted).toBe(true);
    expect(memory?.attention?.certainty).toBe('unknown');
    expect(memory?.attention?.depth).toBe(0);
  });
});
