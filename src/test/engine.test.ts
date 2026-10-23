import { describe, expect, it } from 'vitest';
import { ASPECTS, beginChapter, emptyState, pinEvidence, submitDeduction, takeTurn } from '@/lib/engine';

function investigated() {
 let s = beginChapter(emptyState('kormoraunt', 42));
 for (const action of ['Inspect the stain', 'Question The Stone Grandmother', 'Visit The Salt Archive', 'Inspect the register', 'Question The Lantern Saint']) s = takeTurn(s, action);
 return s;
}
describe('non-AI literary engine', () => {
 it('reproduces the same chapter from the same seed', () => expect(beginChapter(emptyState('random', 42))).toEqual(beginChapter(emptyState('random', 42))));
 it('opens with seven passages and a sealed revelation', () => {
  const s = beginChapter(emptyState('kormoraunt', 42));
  expect(s.log.filter(l => l.kind === 'passage')).toHaveLength(7);
  expect(s.revelationFound).toBe(false);
  expect(s.currentLocation).toBe('Father’s Workshop');
 });
 it('collects exactly four distinct witnesses without repeat farming', () => {
  const s = investigated();
  expect(s.evidence).toHaveLength(4);
  expect(takeTurn(s, 'Question The Lantern Saint').evidence).toHaveLength(4);
  expect(s.evidence.map(e => e.aspect).sort()).toEqual([...ASPECTS].sort());
 });
 it('will not accept a correct deduction without pinned evidence', () => {
  const s = investigated(); if (!s.mystery) throw new Error('Missing mystery');
  expect(submitDeduction(s, s.mystery.solution).revelationFound).toBe(false);
 });
 it('requires all four claims and pinned witnesses to match', () => {
  let s = investigated(); for (const e of s.evidence) s = pinEvidence(s, e.id);
  if (!s.mystery) throw new Error('Missing mystery');
  const wrong = s.mystery.options.agent.find(a => a !== s.mystery?.solution.agent);
  if (!wrong) throw new Error('Missing alternative');
  expect(submitDeduction(s, { ...s.mystery.solution, agent: wrong }).revelationFound).toBe(false);
  const resolved = submitDeduction(s, s.mystery.solution);
  expect(resolved.revelationFound).toBe(true);
  expect(resolved.proximity).toBe(100);
  const next = beginChapter(resolved);
  expect(next.chapter).toBe(2); expect(next.evidence).toHaveLength(0); expect(next.pastRevelations).toHaveLength(1);
 });
 it('does not skip an unresolved chapter', () => { const s = beginChapter(emptyState('kormoraunt', 42)); expect(beginChapter(s)).toEqual(s); });
 it('changes trust through dialogue and retains memory', () => {
  const s = beginChapter(emptyState('kormoraunt', 42)); const before = s.characters[3];
  if (!before) throw new Error('Missing statue');
  const after = takeTurn(s, 'Question The Stone Grandmother').characters[3];
  expect(after?.stats.trust).toBe(before.stats.trust + 6); expect(after?.memories).toContain('Question The Stone Grandmother');
 });
 it('does not treat a quote as mystery evidence', () => { const s = takeTurn(beginChapter(emptyState('kormoraunt', 42)), 'I interpret: water and memory'); expect(s.evidence).toHaveLength(0); });
 it('survives a save round trip', () => { const s = investigated(); expect(takeTurn(JSON.parse(JSON.stringify(s)), 'Question The Blind Heron').turn).toBe(s.turn + 1); });
});