import { beforeAll, describe, expect, it } from 'vitest';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { foundNativeCivilization, growNativeCivilization, nativeAccount, type NativeCivilization, type NativePerson, type NativeStory } from '@/lib/native-civilization';
import { nativeCognitiveExpression, testimonyLens } from '@/lib/native-testimony';

let world: NativeCivilization, person: NativePerson, story: NativeStory;
beforeAll(() => {
  world = growNativeCivilization(foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: 23 }, true)), 1000);
  const p = world.people.find(p => p.stories.length > 20);
  if (!p || !p.stories[0]) throw new Error('Real generated fixture has no memories');
  person = p; story = p.stories[0];
}, 120000);

describe('native accumulated lens testimony', () => {
  it('retells on demand deterministically without changing the saved world', () => {
    const before = JSON.stringify(world);
    const a = nativeAccount(world, person, story, 7);
    expect(a).not.toBeNull();
    expect(a).toEqual(nativeAccount(world, person, story, 7));
    expect(JSON.stringify(world)).toBe(before);
    expect(a?.segments.map(s => s.text).join('').trim()).toBe(a?.text);
  });
  it('inherits cognitive divergence from real genes and plasticity rather than an assigned role', () => {
    const changed = { ...person, genes: Array.from({ length: 10 }, () => 0), plastic: Array.from({ length: 10 }, () => -0.3) };
    expect(nativeCognitiveExpression(world, person)).not.toEqual(nativeCognitiveExpression(world, changed));
    expect(testimonyLens(world, person).attention).not.toEqual(testimonyLens(world, changed).attention);
  });
  it('keeps habit failures separate from successes and cites real feedback', () => {
    const lens = testimonyLens(world, person);
    expect(lens.habits.some(h => h.exposure > 0)).toBe(true);
    expect(lens.habits.some(h => h.friction > 0)).toBe(true);
    expect(lens.habits.some(h => h.reinforcement > 0)).toBe(true);
    const valid = new Set([...world.episodes.map(e => e.id), ...(world.takings ?? []).map(t => t.id)]);
    for (const h of lens.habits) for (const id of h.sourceIds) expect(valid.has(id)).toBe(true);
  });
  it('expands different attentional paths and recursive readings of one held memory', () => {
    const accounts = Array.from({ length: 48 }, (_, n) => nativeAccount(world, person, story, n));
    expect(new Set(accounts.map(a => a?.reading.focus)).size).toBeGreaterThanOrEqual(5);
    expect(new Set(accounts.map(a => a?.text)).size).toBeGreaterThan(20);
    expect(new Set(accounts.flatMap(a => a?.reading.deltas.map(d => d.method) ?? [])).size).toBe(7);
    for (const a of accounts) {
      expect(a?.reading.deltas.length).toBeLessThanOrEqual(6);
      a?.reading.deltas.forEach((d, i) => expect(d.previous).toBe(i === 0 ? null : i - 1));
    }
  });
  it('does not invent personal access, witnesses or new causal records', () => {
    expect(nativeAccount(world, person, { ...story, id: 'nonexistent-memory' })).toBeNull();
    const valid = new Set([...world.people.map(p => p.id), ...world.episodes.map(e => e.id), ...world.sites.map(s => s.ecologyId),
      ...world.people.flatMap(p => [...(p.posits ?? []).map(x => x.id), ...(p.etiologies ?? []).map(x => x.id)]),
      ...world.descent.lexicon.map(l => l.referent)]);
    for (const s of person.stories.slice(0, 80)) {
      const a = nativeAccount(world, person, s);
      expect(a?.episode.id).toBe(s.episodeId);
      for (const seg of a?.segments ?? []) if (seg.target) expect(valid.has(seg.target), seg.target).toBe(true);
    }
  });
  it('keeps received stories received and missing reasons missing', () => {
    const received = person.stories.find(s => s.kind === 'received' && !s.explanationHeld);
    if (!received) throw new Error('Fixture must include received memory without its reason');
    const a = nativeAccount(world, person, received);
    expect(a?.reading.sourceIds).toContain(received.episodeId);
    expect(a?.segments.some(s => s.target === received.fromId)).toBe(true);
    expect(a?.episode.success).toBe(world.episodes.find(e => e.id === received.episodeId)?.success);
  });
  it('preserves hundreds of source memories without saving hundreds of expanded paragraphs', () => {
    expect(person.stories.length).toBeGreaterThan(200);
    const a = nativeAccount(world, person, person.stories[200] ?? story);
    expect(a?.repertoire).toBe(person.stories.length);
    expect(a?.reading.deltas.length).toBeLessThanOrEqual(6);
  });
});