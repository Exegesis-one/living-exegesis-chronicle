import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { migrateWorld } from '@/lib/world-migrate';
import { cloneNativeReasonSpace, type NativeCivilization, type NativePerson } from '@/lib/native-civilization';
import { livedInquiry } from '@/lib/native-lived-speech';
import { attributedReasonSpeech, REASONS, reasonSpeech, reasonedPerspective, recordAttributedView, recordReasonAct, stepNativeReasons, transformEvaluation, type ReasonVector } from '@/lib/native-reasons';

REASONS.on = true;
const loaded = migrateWorld<NativeCivilization>(JSON.parse(gunzipSync(readFileSync('public/worlds/seed-15.world')).toString()));
if (!loaded) throw new Error('Seed 15 must load');
const elder = loaded.people.find(p => p.diedAt === undefined && p.stories.length);
if (!elder) throw new Error('Seed 15 must have a living resident with testimony');
const sourceStory = elder.stories.find(s => s.kind === 'witnessed' && loaded.episodes.some(e => e.id === s.episodeId && (e.actor === elder.id || e.listener === elder.id)));
if (!sourceStory) throw new Error('Seed 15 must retain a witnessed contact');
const sourceEvent = loaded.episodes.find(e => e.id === sourceStory.episodeId)!;
const partnerId = sourceEvent.actor === elder.id ? sourceEvent.listener : sourceEvent.actor;
const partner = loaded.people.find(p => p.id === partnerId);
if (!partner) throw new Error('Witnessed contact must retain its partner');

const regard = (smart: number, caring: number, honest: number, weak: number, helpful: number, felt: number) => ({
  est: { look: 0, smell: 0, smart, caring, honest, weak, helpful }, n: 4, felt, why: [],
});
const setRegard = (p: NativePerson, personId: string, value: ReturnType<typeof regard>) => {
  Reflect.set(p, 'regard', { [personId]: value });
};
const storyFor = (id: string, episodeId: string, referent = 'concept:shared-burden') => ({
  ...sourceStory, id, episodeId, fromId: elder.id, kind: 'witnessed' as const, referent,
});
const eventFor = (id: string, tick: number, referent = 'concept:shared-burden') => ({
  ...sourceEvent, id, tick, actor: elder.id, listener: partnerId, referent, success: true, outcome: 1, response: 'coordinate' as const,
});
const worldFor = (speaker: NativePerson, events: NativeCivilization['episodes']): NativeCivilization => ({
  ...loaded, people: [speaker, { ...partner, reasons: undefined }], episodes: events,
});
const vector = (changes: Partial<ReasonVector> = {}): ReasonVector => ({
  competence: 0, virtue: 0, power: 0, warmth: 0, belonging: 0, reliance: 0, security: 0, familiarity: 0, ...changes,
});

describe('resident space of reasons', () => {
  it('uses typed relations as transformations over evaluation vectors', () => {
    const source = vector({ competence: 0.8, virtue: 0.6, security: 0.4 });
    const neutral = vector();
    expect(transformEvaluation('supports', source, neutral, 0.5).competence).toBeCloseTo(0.4);
    expect(transformEvaluation('opposes', source, neutral, 1).competence).toBeCloseTo(-0.8);
    expect(transformEvaluation('resembles', source, neutral, 1).virtue).toBeCloseTo(0.3);
    expect(transformEvaluation('threatens', source, neutral, 1).security).toBeLessThan(0);
    expect(Object.values(transformEvaluation('supports', source, neutral, 3)).every(x => x >= -1 && x <= 1)).toBe(true);
  });

  it('stores witnessed people, events, and concepts with evidence and separate affect', () => {
    const event = eventFor('reason-event:one', 80), story = storyFor('reason-story:one', event.id);
    const speaker: NativePerson = { ...elder, stories: [story] };
    setRegard(speaker, partnerId, regard(-0.8, -0.5, -0.6, 0.1, -0.7, -0.6));
    const world = worldFor(speaker, [event]);
    stepNativeReasons(world, 80);

    const space = speaker.reasons;
    expect(space).toBeDefined();
    expect(space!.perspectives.length).toBeLessThanOrEqual(REASONS.MAX_PERSPECTIVES);
    const personView = reasonedPerspective(world, speaker, `person:${partnerId}`);
    const eventView = reasonedPerspective(world, speaker, `event:${event.id}`);
    const conceptView = reasonedPerspective(world, speaker, 'concept:shared-burden');
    expect(personView?.target).toEqual({ kind: 'person', ref: partnerId });
    expect(eventView?.target).toEqual({ kind: 'event', ref: event.id });
    expect(conceptView?.target).toEqual({ kind: 'concept', ref: 'concept:shared-burden' });
    expect(personView?.sourceIds).toEqual(expect.arrayContaining([story.id, event.id]));
    expect(personView?.affect.valence).toBe(-0.6);
    expect(personView?.values.competence).toBe(-0.8);
    expect(space!.links.some(link => link.relation === 'supports' && link.sourceIds.includes(event.id))).toBe(true);
  });

  it('keeps a superseded view when new witnessed evidence changes the evaluation', () => {
    const event = eventFor('reason-event:old', 80), story = storyFor('reason-story:old', event.id);
    const speaker: NativePerson = { ...elder, stories: [story] };
    setRegard(speaker, partnerId, regard(-0.8, -0.5, -0.6, 0.1, -0.7, -0.6));
    const first = worldFor(speaker, [event]);
    stepNativeReasons(first, 80);
    const old = reasonedPerspective(first, speaker, `person:${partnerId}`);
    if (!old) throw new Error('First evaluation must be grounded');

    const laterEvent = eventFor('reason-event:new', 160), laterStory = storyFor('reason-story:new', laterEvent.id);
    speaker.stories = [story, laterStory];
    setRegard(speaker, partnerId, regard(0.9, 0.8, 0.9, -0.5, 0.8, 0.7));
    const later = worldFor(speaker, [event, laterEvent]);
    stepNativeReasons(later, 160);

    const changed = reasonedPerspective(later, speaker, `person:${partnerId}`);
    expect(changed?.values.competence).toBe(0.9);
    expect(changed?.previous?.values.competence).toBe(old.values.competence);
    expect(changed?.previous?.sourceIds).toContain(event.id);
    expect(speaker.reasons?.revisions?.some(revision => revision.sourceIds.includes(laterEvent.id))).toBe(true);
    (later as { reactions?: unknown }).reactions = [{ who: speaker.id, t: 150, cause: 'kindness', ref: partnerId, felt: 0.8, what: { act: 'shared', n: 0.5 } }];
    expect(reasonSpeech(later, speaker, `person:${partnerId}`)?.sourceIds).toEqual(expect.arrayContaining([laterEvent.id]));
    const topic = { kind: 'event' as const, ref: laterEvent.id };
    recordReasonAct(later, speaker.id, partnerId, 'challenge', topic, [laterEvent.id], 160, 0.9);
    recordAttributedView(speaker, partnerId, topic, 'challenge', 'direct', [laterEvent.id], 160, 0.9);
    const inquiry = livedInquiry(later, speaker, partnerId);
    expect(inquiry?.text).toContain(partner.name);
    expect(inquiry?.text).toContain('challenged what was said');
    expect(inquiry?.text).not.toBe('');
    expect(inquiry?.sourceIds).toContain(laterEvent.id);
  });

  it('bounds saved nodes, links, and evidence while consuming stories in batches', () => {
    const events = Array.from({ length: 120 }, (_, i) => eventFor(`reason-event:cap:${i}`, 80 + i * 80, `concept:cap:${i}`));
    const stories = events.map((event, i) => storyFor(`reason-story:cap:${i}`, event.id, event.referent));
    const speaker: NativePerson = {
      ...elder, stories, reasons: { version: 1 as const, storyCursor: 0, perspectives: [], links: [] },
    };
    const world = worldFor(speaker, events);
    for (let tick = 80; tick <= 1200; tick += 80) stepNativeReasons(world, tick);

    expect(speaker.reasons?.storyCursor).toBe(120);
    expect(speaker.reasons?.perspectives.length).toBeLessThanOrEqual(REASONS.MAX_PERSPECTIVES);
    expect(speaker.reasons?.links.length).toBeLessThanOrEqual(REASONS.MAX_LINKS);
    expect(speaker.reasons?.perspectives.every(node => node.sourceIds.length <= REASONS.MAX_SOURCES)).toBe(true);
    expect(speaker.reasons?.links.every(link => link.sourceIds.length <= REASONS.MAX_SOURCES)).toBe(true);
  });

  it('deep-clones reason state and leaves legacy saves without the optional field valid', () => {
    const event = eventFor('reason-event:clone', 80), story = storyFor('reason-story:clone', event.id);
    const speaker: NativePerson = { ...elder, stories: [story] };
    setRegard(speaker, partnerId, regard(0.8, 0.6, 0.6, -0.2, 0.7, 0.2));
    const world = worldFor(speaker, [event]);
    stepNativeReasons(world, 80);
    const reasons = speaker.reasons!;
    const copied = cloneNativeReasonSpace(reasons);
    expect(copied).not.toBe(reasons);
    expect(copied.perspectives).not.toBe(reasons.perspectives);
    expect(copied.perspectives[0]!.values).not.toBe(reasons.perspectives[0]!.values);
    expect(loaded.people.every(p => p.reasons === undefined)).toBe(true);
  });

  it('records compact exchanges and a grounded, one-hop model of what another resident said', () => {
    const event = eventFor('reason-event:dialogue', 80), speaker: NativePerson = { ...elder, stories: [] }, listener: NativePerson = { ...partner, stories: [] };
    const world = worldFor(listener, [event]); world.people = [speaker, listener];
    const topic = { kind: 'event' as const, ref: event.id };
    recordReasonAct(world, speaker.id, listener.id, 'reason', topic, [event.id], 80, 0.8);
    recordAttributedView(listener, speaker.id, topic, 'reason', 'direct', [event.id], 80, 0.8);
    const testimony = attributedReasonSpeech(world, listener, speaker.id);
    expect(speaker.reasons?.dialogue?.[0]).toMatchObject({ kind: 'reason', speakerId: speaker.id, listenerId: listener.id, sourceIds: [event.id] });
    expect(listener.reasons?.dialogue?.[0]?.kind).toBe('reason');
    expect(listener.reasons?.attributions).toHaveLength(1);
    expect(speaker.reasons?.attributions).toHaveLength(0);
    expect(testimony?.text).toContain(speaker.name);
    expect(testimony?.text).toContain('gave a reason');
    expect(testimony?.sourceIds).toContain(event.id);
    const copied = cloneNativeReasonSpace(listener.reasons!);
    expect(copied.dialogue).not.toBe(listener.reasons?.dialogue);
    expect(copied.dialogue?.[0]?.topic).not.toBe(listener.reasons?.dialogue?.[0]?.topic);
    expect(copied.attributions?.[0]?.sourceIds).not.toBe(listener.reasons?.attributions?.[0]?.sourceIds);

    for (let i = 0; i < REASONS.MAX_DIALOGUE + 5; i++) recordReasonAct(world, speaker.id, listener.id, 'question', topic, [event.id], 81 + i);
    expect(listener.reasons?.dialogue).toHaveLength(REASONS.MAX_DIALOGUE);
  });

  it('forms abstractions, requires independent episodes for supported principles, and keeps opposing evidence open', () => {
    const specs = [
      ['river', 1], ['river', 2], ['river', -1],
      ['debt', 1], ['debt', 2], ['debt', -1],
    ] as const;
    const events = specs.map(([concept, outcome], i) => ({
      ...eventFor(`reason-event:higher:${i}`, 80, `concept:${concept}`), success: outcome > 0, outcome,
    }));
    const stories = events.map((event, i) => storyFor(`reason-story:higher:${i}`, event.id, event.referent));
    const speaker: NativePerson = { ...elder, stories };
    const world = worldFor(speaker, events);
    stepNativeReasons(world, 80);

    const space = speaker.reasons!;
    const principle = space.principles?.find(item => item.topic.ref === 'concept:river' && item.relation === 'supports');
    const contradiction = space.contradictions?.find(item => item.topic.ref === 'concept:river');
    expect(space.abstractions?.some(item => item.members.includes('concept:river') && item.members.includes('concept:debt') && !item.provisional)).toBe(true);
    expect(principle?.status).toBe('supported');
    expect(principle?.evidenceClusters.length).toBeGreaterThanOrEqual(2);
    expect(contradiction).toMatchObject({ status: 'open' });
    expect(contradiction?.supportSourceIds).toContain(events[0]!.id);
    expect(contradiction?.opposeSourceIds).toContain(events[2]!.id);
    expect(contradiction?.revisionIds?.length).toBeGreaterThan(0);
  });
});
