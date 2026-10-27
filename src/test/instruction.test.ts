import { describe, expect, it } from 'vitest';
import type { AmnesiacState, CharacterCard } from '@/lib/amnesiac';
import { DEPTH_AT, growSocratic, inscribe, lessonTurn, socraticScore, startLesson, freshLesson, SOCRATIC_EVERY } from '@/lib/instruction';

const card = (id: string, extra: Partial<CharacterCard> = {}): CharacterCard => ({ id, entries: [{ section: 'Basics', field: 'Name', value: id, citation: { text: '' } } as never], communityId: 'g', capacities: { brawn: 0, dexterity: 0, cunning: 1, scruple: 1, plasticity: 2 }, ...extra });
const state = (cs: CharacterCard[], ticks = 0) => ({ characters: cs, world: { ticks, infill: [], communities: [] } } as unknown as AmnesiacState);

describe('Socratic instruction', () => {
  it('questions and counter-examples score above flat orders', () => {
    expect(socraticScore('What if the stones lean?', freshLesson()).score).toBeGreaterThan(socraticScore('You must obey', freshLesson()).score);
  });
  it('a patient student keeps going past three turns and learns a skill', () => {
    let s = state([card('ann')]);
    let { lesson } = startLesson(s.characters[0]!);
    expect(lesson.patience).toBeGreaterThan(3);
    const qs = ['Why does an arch of stone stand?', 'But what if the stones lean against each other?', 'Then why does a heavy wall still fall?', 'What if each stone pushes toward the keystone?'];
    let learned = false;
    for (const q of qs) { const r = lessonTurn(s, 'ann', q, lesson); s = r.state; lesson = r.lesson; learned ||= !!r.learned; }
    expect(lesson.turns).toBe(4);
    expect(learned).toBe(true);
    expect(s.characters[0]!.taught?.[0]?.domain).toBe('building');
    expect(s.characters[0]!.bonds?.['player']).toBeGreaterThan(0);
  });
  it('badgering runs patience out and ends the lesson', () => {
    let s = state([card('bo', { capacities: { brawn: 2, dexterity: 0, cunning: -2, scruple: -2, plasticity: -2 } })]);
    let { lesson } = startLesson(s.characters[0]!);
    for (let i = 0; i < 6 && lesson.active; i++) { const r = lessonTurn(s, 'bo', 'You must obey, fool', lesson); s = r.state; lesson = r.lesson; }
    expect(lesson.active).toBe(false);
    expect(lesson.insight).toBeLessThan(DEPTH_AT[0]!);
  });
  it('socratic students pass a shallower skill to a neighbour on the cadence', () => {
    let s = state([card('t'), card('p')], SOCRATIC_EVERY);
    s = inscribe(s, 't', { name: 'Load and Thrust', domain: 'building', depth: 2, fromId: 'player', tick: 0, socratic: true }, 2);
    const next = growSocratic(s);
    expect(next.characters.find(c => c.id === 'p')?.taught?.[0]).toMatchObject({ domain: 'building', depth: 1, fromId: 't' });
  });
});

describe('lesson coherence', () => {
  it('generic questions do not inscribe understanding', () => {
    const s = state([card('generic')]);
    let { lesson } = startLesson(s.characters[0] as CharacterCard);
    for (const q of ['Why?', 'What makes you important?', 'Why do you say that?', 'What do you mean?']) {
      const r = lessonTurn(s, 'generic', q, lesson);
      expect(r.learned).toBeUndefined();
      lesson = r.lesson;
    }
    expect(lesson.insight).toBe(0);
    expect(lesson.depth).toBe(0);
  });
  it('repeating a counterexample does not count as a new demonstration', () => {
    const s = state([card('repeat')]);
    const { lesson } = startLesson(s.characters[0] as CharacterCard);
    const first = lessonTurn(s, 'repeat', 'But what if the stones lean against each other?', lesson);
    const again = lessonTurn(s, 'repeat', 'But what if the stones lean against each other?', first.lesson);
    expect(again.lesson.insight).toBe(first.lesson.insight);
    expect(again.lesson.demonstrations).toBe(1);
    expect(again.learned).toBeUndefined();
  });
  it('a bare why stays on the current craft without awarding a skill', () => {
    const c = card('salt', { entries: [...card('salt').entries, { field: 'Occupation', value: 'Salt boiler' } as never] });
    const s = state([c]);
    const first = lessonTurn(s, c.id, 'What is vital to your work?', startLesson(c).lesson);
    const second = lessonTurn(s, c.id, 'Why?', first.lesson);
    expect(first.reply).toMatch(/steady heat/);
    expect(second.lesson.domain).toBe('craft');
    expect(second.reply).toMatch(/weak brine/);
    expect(second.learned).toBeUndefined();
  });
  it('a blunt student still understands a why about the work just discussed', () => {
    const c = card('blunt', { capacities: { brawn: 2, dexterity: 0, cunning: -2, scruple: 0, plasticity: 0 }, entries: [...card('blunt').entries, { field: 'Occupation', value: 'Fisher' } as never] });
    const s = state([c]);
    const first = lessonTurn(s, c.id, 'What is vital to your work?', startLesson(c).lesson);
    const next = lessonTurn(s, c.id, 'Why?', first.lesson);
    expect(next.lesson.domain).toBe('craft');
    expect(next.reply).toMatch(/changed current/);
    expect(next.reply).not.toMatch(/Riddles/);
    expect(next.learned).toBeUndefined();
  });
  it('filler gains no insight and changing subject re-routes the domain', () => {
    const s = state([card('cy')]);
    let { lesson } = startLesson(s.characters[0]!);
    lesson = lessonTurn(s, 'cy', 'Why does an arch of stone stand?', lesson).lesson;
    const hm = lessonTurn(s, 'cy', 'Hmmm', lesson);
    expect(hm.lesson.insight).toBe(lesson.insight);
    const sw = lessonTurn(s, 'cy', 'Why do the fish leave the river?', hm.lesson);
    expect(sw.lesson.domain).toBe('water');
  });
});
