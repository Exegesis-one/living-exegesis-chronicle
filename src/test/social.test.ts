import { describe, expect, it } from 'vitest';
import { addMotifs, makeQuestion, nearestSocialTarget, retainQuestion, type SocialTarget } from '../lib/social';
import { motifs } from '../lib/library';
import { advanceLivingAtlas, applyRoll, chartPlace, emptyAmnesiac, residentMotifVector, rollDice, visitCommunity, type AmnesiacState } from '../lib/amnesiac';

const target: SocialTarget = { id: 'b', residentId: 'b', kind: 'resident', name: 'Bram', x: 1, y: 0 };
const citation = { text: 'Remember the river and the king who ruled it.', cite: 'Test book · folio 1 ¶1 s.1', note: '' };
function frontier() {
  let s = emptyAmnesiac();
  for (let i = 0; i < 3; i++) s = chartPlace(applyRoll(s, rollDice(() => 0)), `Hill ${i}`, 'region', 'A terraced hillside above the river.');
  return s;
}

describe('resident motif bookkeeping', () => {
  it('counts each relevant category once per generated text and accumulates without mutating', () => {
    const original = { water: 2 };
    const next = addMotifs(original, ['water', 'water', 'memory', 'power']);
    expect(next).toEqual({ water: 3, memory: 1, power: 1 });
    expect(original).toEqual({ water: 2 });
    expect(addMotifs(next, ['water'])).toEqual({ water: 4, memory: 1, power: 1 });
    expect(addMotifs(next, [])).toEqual(next);
  });
  it('records occupation and custom generation from actual resident citations', () => {
    const s = advanceLivingAtlas(frontier(), 15_000);
    const resident = s.characters[0];
    if (!resident) throw new Error('Missing resident');
    const found = motifs(resident.entries[0]?.citation.text ?? '');
    const expected = addMotifs(addMotifs({}, found), [found[0] ?? 'memory']);
    expect(resident.motifVector).toEqual(expected);
    expect(resident.questions).toEqual([]);
  });
  it('recovers legacy provenance without moving discoveries, clearing readings or rewriting entries', () => {
    const saved = applyRoll(advanceLivingAtlas(frontier(), 30_000), rollDice(() => 0));
    const legacy: AmnesiacState = { ...saved, characters: saved.characters.map(({ motifVector, questions, ...c }) => c) };
    const original = JSON.parse(JSON.stringify(legacy));
    const migrated = advanceLivingAtlas(legacy, 5000);
    expect(legacy).toEqual(original);
    expect(migrated.places).toEqual(legacy.places);
    expect(migrated.current).toEqual(legacy.current);
    expect(migrated.characters.map(c => c.entries)).toEqual(legacy.characters.map(c => c.entries));
    for (const c of migrated.characters) expect(c.motifVector).toEqual(residentMotifVector(c));
    expect(migrated.characters.every(c => c.motifVector !== undefined)).toBe(true);
  });
});

describe('emergent questions', () => {
  it('extracts a cited claim fragment and keeps only motifs found in its passage', () => {
    const question = makeQuestion('a', target, citation, 8);
    expect(question?.claimFragment).toBe(citation.text);
    expect(question?.motifs).toEqual(['memory', 'water', 'power']);
    expect(question?.citation.text).toBe(citation.text);
    expect(question?.citation.cite).toBe(citation.cite);
    expect(question?.targetId).toBe('b');
    expect(makeQuestion('a', target, { ...citation, text: 'A bright coat hangs on a peg.' }, 8)).toBeNull();
    expect(makeQuestion('a', target, citation, 8)).toEqual(question);
  });
  it('targets the nearest other resident or structure and never asks about the asker’s own structure', () => {
    const candidates: SocialTarget[] = [target,
      { ...target, id: 'far', residentId: 'c', x: 5 },
      { ...target, id: 'own', residentId: 'a', kind: 'building', x: 0.1 },
      { ...target, id: 'hall', kind: 'building', x: 0.5 }];
    expect(nearestSocialTarget({ x: 0, y: 0 }, 'a', candidates)?.id).toBe('hall');
    expect(nearestSocialTarget({ x: 0, y: 0 }, 'a', candidates.slice(0, 2))?.id).toBe('b');
    expect(nearestSocialTarget({ x: 0, y: 0 }, 'b', [target])).toBeUndefined();
  });
  it('retains exactly two live questions and evicts the oldest, not its motif history', () => {
    const questions = [8, 12, 16].map(t => makeQuestion('a', target, citation, t));
    let pool: NonNullable<typeof questions[number]>[] = [];
    let vector = {};
    for (const q of questions) {
      if (!q) throw new Error('Missing question');
      pool = retainQuestion(pool, q);
      vector = addMotifs(vector, q.motifs);
    }
    expect(pool.map(q => q.createdTick)).toEqual([12, 16]);
    expect(vector).toEqual({ memory: 3, water: 3, power: 3 });
  });
  it('feeds each question into both parties once, while retaining the active reading', () => {
    let s = applyRoll(advanceLivingAtlas(frontier(), 35_000), rollDice(() => 0));
    const before = s;
    s = advanceLivingAtlas(s, 5000);
    const asker = s.characters.find(c => c.questions?.some(q => q.createdTick === 8));
    const question = asker?.questions?.find(q => q.createdTick === 8);
    if (!question || !asker) throw new Error('Expected question on tick 8');
    const recipient = s.characters.find(c => c.id === question.targetResidentId);
    expect(asker.motifVector).toEqual(addMotifs(before.characters.find(c => c.id === asker.id)?.motifVector, question.motifs));
    expect(recipient?.motifVector).toEqual(addMotifs(before.characters.find(c => c.id === recipient?.id)?.motifVector, question.motifs));
    expect(s.current).toEqual(before.current);
    expect(s.rolls).toBe(before.rolls);
    expect(advanceLivingAtlas(s, 0)).toBe(s);
  });
  it('keeps saves and chunked active time deterministic, and bounds the pool during long play', () => {
    const whole = advanceLivingAtlas(frontier(), 240_000);
    let split = frontier();
    for (let i = 0; i < 240; i++) split = advanceLivingAtlas(split, 1000);
    expect(split).toEqual(whole);
    const restored = JSON.parse(JSON.stringify(whole)) as AmnesiacState;
    expect(advanceLivingAtlas(restored, 5000)).toEqual(advanceLivingAtlas(whole, 5000));
    expect(whole.characters.some(c => c.questions?.length)).toBe(true);
    expect(whole.characters.every(c => (c.questions?.length ?? 0) <= 2)).toBe(true);
  });
  it('records Ask why with its original citation without growing or recounting motifs', () => {
    const s = applyRoll(advanceLivingAtlas(frontier(), 40_000), rollDice(() => 0));
    const asker = s.characters.find(c => c.questions?.length);
    const q = asker?.questions?.[0];
    if (!asker?.communityId || !q) throw new Error('Missing asker');
    const visited = visitCommunity(s, asker.communityId, asker.id, 'question', q.id);
    expect(visited.journal.at(-1)?.citation?.cite).toBe(q.citation.cite);
    expect(visited.journal.at(-1)?.text).toContain(q.text);
    expect(visited.characters).toEqual(s.characters);
    expect(visited.current).toEqual(s.current);
    expect(visited.world?.ticks).toBe(s.world?.ticks);
    expect(visitCommunity(s, asker.communityId, asker.id, 'question', 'missing')).toBe(s);
  });
});