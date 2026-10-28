import { describe, expect, it } from 'vitest';
import { initialPlayerLearning, questionTopicOf } from '@/lib/contest';

describe('contest and player learning', () => {
  it('keys repetition on the question topic, not wording', () => {
    expect(questionTopicOf('What is your work?')).toBe(questionTopicOf('Tell me about your trade'));
    expect(questionTopicOf('Where is the river?')).toBe(questionTopicOf('where is the river'));
    expect(questionTopicOf('Where is the river?')).not.toBe(questionTopicOf('Where is the mill?'));
  });
  it('rescales saturated village learning so the player can move it', () => {
    const l = initialPlayerLearning({ forms: { inquire: 150, explain: 150, repair: 150, boundary: 150 }, openness: 0.95, repairs: 40, useful: 90 });
    expect(Object.values(l.forms).reduce((a, b) => a + b, 0)).toBeCloseTo(7);
    expect(l.openness).toBeLessThanOrEqual(0.65);
    expect(l.repairs).toBe(0);
  });
});
