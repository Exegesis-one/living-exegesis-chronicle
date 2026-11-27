import { describe, expect, it } from 'vitest';
import { PIGMENT_STOPS, pigmentTone } from '@/lib/color-gradation';

describe('continuous pigment gradation', () => {
  it('uses six ordered gradations rather than a flat fill or two-tone split', () => {
    expect(PIGMENT_STOPS).toHaveLength(6);
    expect([...PIGMENT_STOPS]).toEqual([...PIGMENT_STOPS].sort((a, b) => a - b));
    expect(new Set(PIGMENT_STOPS.map(t => pigmentTone([100, 140, 80], t).join(','))).size).toBe(6);
  });
  it('moves smoothly from a lit surface through the base colour into shade', () => {
    const base = [100, 140, 80];
    expect(pigmentTone(base, 0)[1]!).toBeGreaterThan(base[1]!);
    expect(pigmentTone(base, .5)[1]!).toBeGreaterThan(pigmentTone(base, 1)[1]!);
    expect(pigmentTone(base, 1)[1]!).toBeLessThan(base[1]!);
  });
  it('keeps every graded channel in the displayable colour range', () => {
    for (const t of PIGMENT_STOPS) for (const channel of pigmentTone([0, 128, 255], t)) {
      expect(channel).toBeGreaterThanOrEqual(0);
      expect(channel).toBeLessThanOrEqual(255);
    }
  });
});
