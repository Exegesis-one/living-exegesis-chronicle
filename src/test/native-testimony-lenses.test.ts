import { beforeAll, describe, expect, it } from 'vitest';
import { emptyAmnesiac } from '@/lib/amnesiac';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { foundNativeCivilization, growNativeCivilization, nativeAccount, type NativeCivilization, type NativePerson, type NativeStory } from '@/lib/native-civilization';
import { nativeCognitiveExpression, testimonyLens } from '@/lib/native-testimony';
import { counselSourceId, type Counsel } from '@/lib/native-counsel';
import { voiceOf } from '@/lib/native-voice';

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
  it('carries a remembered relationship arc into testimony of one contact', () => {
    const shockId = voiceOf(world, person).affect.shock?.episodeId;
    const heldStory = person.stories.find(s => {
      const event = world.episodes.find(e => e.id === s.episodeId);
      return s.episodeId !== shockId && event && (event.actor === person.id || event.listener === person.id);
    });
    if (!heldStory) throw new Error('Fixture must include a personally witnessed contact');
    const event = world.episodes.find(e => e.id === heldStory.episodeId)!;
    const partner = event.actor === person.id ? event.listener : event.actor;
    const later = [false, true].map((success, i) => ({
      ...event,
      id: `development:${i}`,
      tick: event.tick + i + 1,
      actor: person.id,
      listener: partner,
      success,
      outcome: success ? 1 : -1,
      response: success ? 'coordinate' as const : 'repair' as const,
    }));
    const laterStories = later.map((e, i) => ({
      id: `development-story:${i}`, episodeId: e.id, fromId: partner, parentIds: [],
      kind: 'witnessed' as const, retainedForm: e.form, explanationHeld: true, referent: e.referent,
    }));
    const developedPerson = { ...person, stories: [heldStory, ...laterStories] };
    const developedWorld = {
      ...world,
      ticks: Math.max(world.ticks, ...later.map(e => e.tick)),
      episodes: [...world.episodes, ...later],
      people: world.people.map(p => p.id === person.id ? developedPerson : p),
    };

    const account = nativeAccount(developedWorld, developedPerson, heldStory, 11);

    expect(account?.text).toContain(`I remember 3 times working with ${world.people.find(p => p.id === partner)?.name}`);
    expect(account?.text).toContain('By the most recent time, we made it work again.');
    expect(account?.reading.sourceIds).toEqual(expect.arrayContaining(later.map(e => e.id)));
    expect(account?.segments.some(s => s.target === later[1]?.id)).toBe(true);
  });
  it('lets problem-solving history shape the lens and recalls changing advice with its outcomes', () => {
    const shockId = voiceOf(world, person).affect.shock?.episodeId;
    const heldStory = person.stories.find(s => {
      const event = world.episodes.find(e => e.id === s.episodeId);
      return s.episodeId !== shockId && event && (event.actor === person.id || event.listener === person.id);
    });
    if (!heldStory) throw new Error('Fixture must include a personally witnessed contact');
    const event = world.episodes.find(e => e.id === heldStory.episodeId)!;
    const partner = event.actor === person.id ? event.listener : event.actor;
    const firstTick = Math.max(event.tick, person.bornAt ?? 0) + 1;
    const advice: Counsel[] = [
      { t: firstTick, site: person.siteId, asker: person.id, advisor: partner, domain: 'gather', problem: 'hidden', outcome: 'took', offered: 'gather:first', name: 'reed basket', trust: 0.6, result: 'worse' },
      { t: firstTick + 1, site: person.siteId, asker: person.id, advisor: partner, domain: 'gather', problem: 'buried', outcome: 'took', offered: 'gather:later', name: 'stone hook', trust: 0.6, result: 'better' },
    ];
    const techniques: NonNullable<NativePerson['tech']> = [
      { id: 'gather:own:1', domain: 'gather', material: 'wood', method: 'stick', form: { reach: 0.5, hold: 0.5, sort: 0.5 }, fit: 0.5, name: 'wood digging stick', by: person.id, tick: firstTick, from: 'gather:own:0', gen: 1 },
      { id: 'gather:own:2', domain: 'gather', material: 'reed', method: 'basket', form: { reach: 0.5, hold: 0.6, sort: 0.5 }, fit: 0.6, name: 'reed basket', by: person.id, tick: firstTick + 1, from: 'gather:own:1', gen: 2, mix: 'gather:other' },
    ];
    const developedPerson = {
      ...person,
      diedAt: undefined,
      tech: techniques,
      dayRing: [
        { t: firstTick, kind: 'refine', with: person.id, src: 'gather:hold:up', obj: 'hidden' },
        { t: firstTick + 1, kind: 'refine-fail', with: person.id, src: 'gather:sort:up', obj: 'buried' },
      ],
    };
    const developedWorld = {
      ...world,
      ticks: Math.max(world.ticks, firstTick + 1),
      counsel: advice,
      people: world.people.map(p => p.id === person.id ? developedPerson : p),
    };
    const lens = testimonyLens(developedWorld, developedPerson);
    const baselinePerson = { ...developedPerson, tech: [], dayRing: [] };
    const baselineWorld = { ...developedWorld, counsel: [], people: world.people.map(p => p.id === person.id ? baselinePerson : p) };
    const baselineLens = testimonyLens(baselineWorld, baselinePerson);
    const before = JSON.stringify(developedWorld);
    const variants = Array.from({ length: 128 }, (_, variant) => nativeAccount(developedWorld, developedPerson, heldStory, variant));
    const account = variants.find(a => a?.text.includes('reed basket') && a.text.includes('stone hook'));

    expect(lens.problemSolving).toMatchObject({
      domains: 1, retained: 2, revisions: 1, combined: 1, experiments: 2,
      failedExperiments: 1, counsel: 2, adviceBetter: 1, adviceWorse: 1,
    });
    expect(lens.problemSolving.sourceIds).toEqual(expect.arrayContaining([
      ...techniques.map(t => t.id), ...advice.map(counselSourceId),
    ]));
    expect(lens.attention.who).toBeGreaterThan(baselineLens.attention.who);
    expect(lens.attention.how).toBeGreaterThan(baselineLens.attention.how);
    expect(lens.methods.skeptical).toBeGreaterThan(baselineLens.methods.skeptical);
    expect(account?.text).toContain('hidden');
    expect(account?.text).toContain('buried');
    expect(account?.reading.sourceIds).toEqual(expect.arrayContaining(advice.map(counselSourceId)));
    expect(JSON.stringify(developedWorld)).toBe(before);
  });
  it('uses the wider life history when no single relationship or practice dominates', () => {
    const heldStory = person.stories.find(s => {
      const event = world.episodes.find(e => e.id === s.episodeId);
      return event && (event.actor === person.id || event.listener === person.id);
    });
    if (!heldStory) throw new Error('Fixture must include a personally witnessed contact');
    const event = world.episodes.find(e => e.id === heldStory.episodeId)!;
    const currentPartner = event.actor === person.id ? event.listener : event.actor;
    const others = world.people.filter(p => p.id !== person.id && p.id !== currentPartner).slice(0, 4);
    if (others.length < 4) throw new Error('Fixture must include four other people');
    const history = others.map((other, i) => ({
      ...event,
      id: `life:${i}`,
      tick: event.tick + i + 1,
      actor: person.id,
      listener: other.id,
      gameId: `life-practice:${i}`,
      referent: `life-referent:${i}`,
      success: i % 2 === 0,
      outcome: i % 2 === 0 ? 1 : -1,
    }));
    const historyStories = history.map((e, i) => ({
      id: `life-story:${i}`, episodeId: e.id, fromId: e.listener, parentIds: [],
      kind: 'witnessed' as const, retainedForm: e.form, explanationHeld: true, referent: e.referent,
    }));
    const developedPerson = { ...person, stories: [heldStory, ...historyStories] };
    const developedWorld = {
      ...world,
      ticks: Math.max(world.ticks, ...history.map(e => e.tick)),
      episodes: [...world.episodes, ...history],
      people: world.people.map(p => p.id === person.id ? developedPerson : p),
    };

    const account = nativeAccount(developedWorld, developedPerson, heldStory, 13);

    expect(account?.text).toContain('I have kept 5 remembered contacts across 5 people.');
    expect(account?.reading.sourceIds).toEqual(expect.arrayContaining(history.map(e => e.id)));
    expect(account?.text).toContain(`The most recent was with ${others[3]?.name}`);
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