import { describe, expect, it } from 'vitest';
import { generateSeeds, historyOf, OPPOSITIONS } from '../lib/caf/narrative-grammar';

const worlds = Array.from({ length: 24 }, (_, i) => i + 1);
const all = worlds.flatMap(w => { const h = historyOf(w); return generateSeeds(h, 8).map(s => ({ w, s })); });

describe('narrative-grammar', () => {
  it('is deterministic', () => {
    expect(generateSeeds(historyOf(7), 5)).toEqual(generateSeeds(historyOf(7), 5));
  });
  it('never leaves a seed the history refuses: every final need is met or open', () => {
    for (const { s } of all) expect(s.checks.every(c => c.status !== 'unmet')).toBe(true);
  });
  it('keeps what the history forced it to give up', () => {
    for (const { s } of all) { expect(s.revisions.length > 0).toBe(s.firstStatement !== undefined); if (s.firstStatement) expect(s.firstStatement).not.toBe(s.statement); }
    expect(all.some(x => x.s.revisions.length > 0)).toBe(true);
  });
  it('begins where the history put the people, and orders its functions Propp-style', () => {
    for (const { s } of all) { expect(s.story.functions[0]).toBe('lack'); expect(s.story.actants.subject).toBe('the people'); }
  });
  it('diverges: many shapes, several endings, and oppositions the history leaves open appear only as helpers', () => {
    expect(new Set(all.map(x => x.s.shape)).size).toBeGreaterThan(40);
    expect(new Set(all.map(x => x.s.story.end.arc)).size).toBe(4);
    const open = OPPOSITIONS.filter(o => !o.given).map(o => o.id);
    for (const { s } of all) expect(open.includes(s.story.opposition)).toBe(false);
  });
});
