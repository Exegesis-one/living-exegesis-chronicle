import { describe, expect, it } from 'vitest';
import { ORDER, OPERATOR } from '../lib/native-ecology';

describe('access kinds map onto physical operators', () => {
  it('every ordered kind has at least one operator and no extra kinds exist', () => {
    expect(Object.keys(OPERATOR).sort()).toEqual([...ORDER].sort());
    for (const k of ORDER) expect(OPERATOR[k].length).toBeGreaterThan(0);
  });
});
