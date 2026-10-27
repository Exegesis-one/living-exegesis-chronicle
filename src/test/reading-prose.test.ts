import { describe, expect, it } from 'vitest';
import { iterateReading, METHODS, OPERATORS } from '../lib/hermeneutics';
import { readingExcerpt } from '../lib/reading-prose';

describe('source-preserving philosophical readings', () => {
  const source = "[1000]Lucian's cock spoke to its master. The master listened.";
  const lens = 'The tide carried the boat to shore.';
  const address = { bookId: 'test', page: 7, paragraph: 2, sentence: 1 };
  it('removes apparatus only from derived excerpts', () => {
    expect(readingExcerpt(source)).toBe("Lucian's cock spoke to its master.");
    expect(source.startsWith('[1000]')).toBe(true);
  });
  it.each(METHODS)('%s compares complete accounts instead of inventing noun relations', method => {
    const result = OPERATORS[method](source, lens);
    expect(result).toContain("Lucian's cock spoke to its master.");
    expect(result).toContain(lens);
    expect(result).not.toMatch(/\[1000\]|measure of lucian|turns lucian|lucian must become/);
  });
  it('deep re-readings stay bounded while retaining every provenance step', () => {
    const claim = iterateReading({ text: source, label: 'source', address }, Array.from({ length: 14 }, (_, i) => ({ method: METHODS[i % METHODS.length] ?? 'skeptical', lens: { text: lens, label: 'shore' } })), 'g', 'c', 0);
    expect(claim.proposition.length).toBeLessThan(1000);
    expect(claim.ancestry.length).toBeGreaterThan(1);
    expect(claim.ancestry[0]?.sourceText).toBe(source);
    expect(claim.ancestry.every(a => a.sourceAddress === address)).toBe(true);
  });
});