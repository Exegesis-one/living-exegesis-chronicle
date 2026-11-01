import { describe, expect, it } from 'vitest';
import { diffuseMarks, MARK_BUDGETS, WEIR_REGIMES, weirMarks, studyRegime } from '@/lib/weir-plate';

describe('isolated Weir grammar constraints', () => {
  it('locks the overlap comparison to Scholar without changing the selected mark budget', () => {
    for (const regime of WEIR_REGIMES) for (const budget of MARK_BUDGETS) {
      expect(studyRegime(regime, true)).toBe('scholar');
      expect(weirMarks(studyRegime(regime, true), budget)).toEqual(weirMarks('scholar', budget));
    }
  });
  it('returns the selected reading outside the overlap comparison', () => {
    for (const regime of WEIR_REGIMES) expect(studyRegime(regime, false)).toBe(regime);
  });
  it('keeps the exact 6, 10 and 16-mark budgets in every regime', () => {
    for (const regime of WEIR_REGIMES) for (const budget of MARK_BUDGETS) {
      expect(weirMarks(regime, budget)).toHaveLength(budget);
    }
  });
  it('retains the same six anchors and their geometry when context is removed', () => {
    for (const regime of WEIR_REGIMES) {
      expect(weirMarks(regime, 16).slice(0, 6)).toEqual(weirMarks(regime, 6));
      expect(weirMarks(regime, 10).slice(0, 6)).toEqual(weirMarks(regime, 6));
    }
  });
  it('reorganizes shared identities rather than swapping pictures', () => {
    const a = weirMarks('survey', 6), b = weirMarks('memory', 6), c = weirMarks('scholar', 6);
    expect(a.map(m => m.id)).toEqual(b.map(m => m.id));
    expect(b.map(m => m.id)).toEqual(c.map(m => m.id));
    expect(a[4]?.points).not.toEqual(b[4]?.points);
    expect(b[4]?.points).not.toEqual(c[4]?.points);
  });
  it('starts and settles exactly, allowing reduced motion to bypass diffusion', () => {
    const a = weirMarks('survey', 6), b = weirMarks('scholar', 6);
    expect(diffuseMarks(a, b, 0)).toEqual(a);
    expect(diffuseMarks(a, b, 1)).toEqual(b);
  });
  it('has finite bounded migration across every regime pair and budget', () => {
    for (const from of WEIR_REGIMES) for (const to of WEIR_REGIMES) for (const budget of MARK_BUDGETS) {
      for (let i = 1; i < 20; i++) {
        const marks = diffuseMarks(weirMarks(from, budget), weirMarks(to, budget), i / 20);
        expect(marks).toHaveLength(budget);
        for (const mark of marks) {
          expect(mark.opacity).toBeGreaterThanOrEqual(0);
          expect(mark.opacity).toBeLessThanOrEqual(1);
          for (const [x, y] of mark.points) {
            expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
            expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(900);
            expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(560);
          }
        }
      }
    }
  });
});