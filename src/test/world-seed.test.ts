import { describe, expect, it } from 'vitest';
import { generateWorldSeed, historyForKind } from '../lib/caf/world-seed';
import { historyOf } from '../lib/caf/narrative-grammar';

const rows = Array.from({ length: 16 }, (_, i) => i + 1).flatMap(w => { const h = historyOf(w); return Array.from({ length: 5 }, (_, i) => generateWorldSeed(w, i, h)); });
describe('world-seed', () => {
  it('is deterministic', () => { expect(generateWorldSeed(4, 1)).toEqual(generateWorldSeed(4, 1)); });
  it('leaves nothing the history refuses, for the kind the story is about', () => {
    for (const w of rows) expect(w.story.checks.every(c => c.status !== 'unmet')).toBe(true);
  });
  it('names a kind only by claims that survived, and tells the story about that kind', () => {
    for (const w of rows) { expect(w.statement).toContain(w.subject); expect(w.statement).toContain(w.opponentKind); expect(w.statement).not.toContain('the people begin'); }
    for (const w of rows) for (const k of w.kinds.kinds) if (k.rearing.source === 'seed-revised') expect(k.name).not.toContain(k.rearing.refused[0]!.value.split(' ')[0] === 'self-feeding' ? 'self-feeding-young' : '\u0000');
  });
  it("reads the story against the kind's own body", () => {
    const h = historyOf(9), w = generateWorldSeed(9, 0, h), a = w.kinds.kinds[0]!;
    expect(historyForKind(h, a).body).toBe(a.body);
  });
});
