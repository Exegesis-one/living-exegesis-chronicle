import { describe, expect, it } from 'vitest';
import { resolveIntents, hypotheticalReply } from '@/lib/intent';

describe('intent scaffolding', () => {
  it('resolves listed moves to functions', () => {
    expect(resolveIntents('hypothetical, insult, barter').map(i => i.id)).toEqual(['hypothesize', 'insult', 'barter']);
    expect(resolveIntents('recruit')[0]?.action).toBe('recruit');
    expect(resolveIntents('council')[0]?.id).toBe('contradict');
  });
  it('answers a hypothetical from the trade, not a stock line', () => {
    const c = { id: 'x', entries: [{ field: 'Occupation', value: 'Herder' }] } as never;
    const r = hypotheticalReply(c, 'If you were a bird would your function be the same?');
    expect(r).toMatch(/no hands/);
    expect(r).not.toMatch(/I watch the living stock/);
  });
});
