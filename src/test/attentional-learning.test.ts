import { describe, expect, it } from 'vitest';
import { beginAmnesiac, type AmnesiacState, type CharacterCard } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { growAttentionalLearning, attendedPractice, learningOccasion, customQuestion } from '../lib/attentional-learning';
import { compressBook, decodeBook } from '../lib/book-save';
import { answerDialogue } from '../lib/dialogue';
import { rationalizePractice } from '../lib/schemas';

const base = beginAmnesiac(rng(7), 48);
const resident = base.characters.find(c => c.communityId);
const group = base.world?.communities.find(g => g.id === resident?.communityId);
if (!resident || !group || !base.world) throw new Error('No test settlement');
const citation = resident.entries[0]?.citation;
if (!citation) throw new Error('No source citation');
const custom = { text: 'Each household leaves a basin of fresh water for the next traveller.', citation };
const people: CharacterCard[] = ['a', 'b'].map(id => {
  const { attentional: _old, ...rest } = resident;
  return { ...rest, id, capacities: { cunning: 0, scruple: 3, plasticity: 2 }, bonds: { a: 3, b: 3 } };
});
const state: AmnesiacState = { ...base, characters: people, world: { ...base.world, ticks: 40, communities: [{ ...group, residents: ['a', 'b'], customs: [custom] }], events: [] } };
function at(s: AmnesiacState, tick: number): AmnesiacState {
  if (!s.world) throw new Error('Missing atlas');
  return { ...s, world: { ...s.world, ticks: tick } };
}
function transmission() {
  let s = growAttentionalLearning(state);
  for (let tick = 80; tick <= 400; tick += 40) {
    s = growAttentionalLearning(at(s, tick));
    if (s.characters.some(c => c.attentional?.beliefs.some(b => b.status === 'received'))) return s;
  }
  throw new Error('No transmission');
}

describe('bounded resident attentional learning', () => {
  it('does not inspect every tick, and deterministic episodes apply only once', () => {
    const off = at(state, 41);
    expect(growAttentionalLearning(off)).toBe(off);
    const first = growAttentionalLearning(state);
    expect(first).toEqual(growAttentionalLearning(state));
    expect(growAttentionalLearning(first)).toBe(first);
    expect(first.current).toBe(state.current);
  });
  it('keeps conjectures private before transmitting to a real participant', () => {
    const first = growAttentionalLearning(state);
    const held = first.characters.flatMap(c => c.attentional?.beliefs ?? []);
    expect(held).toHaveLength(1);
    expect(held[0]?.status).toBe('private');
    const s = transmission();
    const received = s.characters.flatMap(c => c.attentional?.beliefs ?? []).find(b => b.status === 'received');
    expect(received?.fromId).toMatch(/^[ab]$/);
    expect(received?.generation).toBeGreaterThan(0);
    expect(received?.parentId).toBeDefined();
    expect(received?.certainty).toBe('interpretation');
  });
  it('never reads speech or writes conjecture into the historical ledger', () => {
    const polluted = { ...state, journal: [...state.journal, { chapter: 1, phase: 'development' as const, heading: 'Speech', text: 'The dragon invented water.', citation: null }] };
    const s = growAttentionalLearning(polluted);
    expect(s.world?.events).toBe(polluted.world?.events);
    expect(s.journal).toBe(polluted.journal);
    expect(s.conversationArchive).toBe(polluted.conversationArchive);
    expect(s.characters.map(c => c.attentional)).toEqual(growAttentionalLearning(state).characters.map(c => c.attentional));
  });
  it('selects concrete fragments by personal interests and existing social ties', () => {
    const g = { ...group, customs: [custom, { text: 'Neighbours mark memory with a token.', citation }] };
    expect(attendedPractice({ ...people[0], id: 'a', entries: resident.entries, motifVector: { water: 4 } }, g, 40)?.text).toBe(custom.text);
    expect(attendedPractice({ ...people[0], id: 'a', entries: resident.entries, motifVector: { memory: 4 } }, g, 40)?.text).toBe(g.customs[1]?.text);
    const a = people[0], b = people[1];
    if (!a || !b) throw new Error('Missing pair');
    expect(learningOccasion({ ...a, kin: { lineage: 'x', generation: 1, sex: 'f', parents: [b.id] } }, b)).toBe('family');
  });
  it('retains all selected derivations and ancestry across compressed saves', () => {
    const s = transmission();
    const restored = decodeBook(compressBook(s));
    expect(restored.characters.map(c => c.attentional)).toEqual(s.characters.map(c => c.attentional));
    expect(decodeBook(compressBook(state)).characters[0]?.attentional).toBeUndefined();
  });
  it('reframes through the receiver’s temperament without changing the selected practice', () => {
    const c = people[0];
    if (!c) throw new Error('Missing resident');
    const q = customQuestion(custom.text);
    const inquisitive = rationalizePractice(state, { ...c, capacities: { cunning: 3, plasticity: 3, scruple: -3, brawn: -3 } }, q, true);
    const guarded = rationalizePractice(state, { ...c, capacities: { cunning: -3, plasticity: -3, scruple: 3, brawn: 3 } }, q, true);
    expect(inquisitive?.weights.ecological).toBeGreaterThan(guarded?.weights.ecological ?? 1);
    expect(guarded?.weights.purifying).toBeGreaterThan(inquisitive?.weights.purifying ?? 1);
    expect(inquisitive?.practice).toBe(guarded?.practice);
  });
  it('keeps an established local warrant out of folk rationalization', () => {
    if (!state.world) throw new Error('Missing atlas');
    const grounded = { ...state, world: { ...state.world, events: [{ id: 'observed-custom', year: 1, kind: 'custom' as const, text: 'We leave a basin of fresh water for the next traveller because travellers lack wells.', motifs: [], citation, settlementId: group.id }] } };
    expect(growAttentionalLearning(grounded)).toBe(grounded);
  });
  it('only reveals a received explanation after the player presses an unknown origin', () => {
    const s = transmission(), c = s.characters.find(c => c.attentional?.beliefs.some(b => b.status === 'received'));
    if (!c) throw new Error('Missing listener');
    const q = customQuestion(custom.text), first = answerDialogue(s, c, q, '');
    expect(first.memory.attention?.certainty).toBe('unknown');
    const next = answerDialogue(s, c, 'Why?', '', first.memory);
    expect(next.memory.attention?.certainty).toBe('interpretation');
    expect(next.memory.attention?.layer).toBe('mythic');
    expect(next.body).toContain(c.attentional?.beliefs[0]?.rationalization.claim);
    expect(next.memory.attention?.trail.some(step => step.eventId)).toBe(false);
  });
  it('bounds saved beliefs and episodes over long-running attention', () => {
    let s = state;
    for (let tick = 40; tick <= 1600; tick += 40) s = growAttentionalLearning(at(s, tick));
    for (const c of s.characters) {
      expect(c.attentional?.episodes.length).toBeLessThanOrEqual(6);
      expect(c.attentional?.beliefs.length).toBeLessThanOrEqual(8);
    }
  });
});