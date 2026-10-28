import { describe, expect, it } from 'vitest';
import { beginAmnesiac, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { buildMasterMyth } from '@/lib/master-myth';
import { EXCHANGES_PER_CHARACTER, freshCivicProfile, growCivic, interpretEpisode, legalStage, legalSystem, reasonExchange, reasoningReward, trainCivic } from '@/lib/civic-learning';
import { compressBook, decodeBook } from '@/lib/book-save';
import { answerDialogue } from '@/lib/dialogue';

const base = beginAmnesiac(() => 0.42, 36);
function fixture(): AmnesiacState {
  const c = base.characters.find(c => c.communityId), g = base.world?.communities[0];
  if (!c || !g || !base.world) throw new Error('Missing fixture');
  const characters: CharacterCard[] = ['a', 'b', 'c'].map((id, i) => ({ ...c, id, communityId: g.id, questions: [], capacities: { brawn: i - 1, dexterity: 0, cunning: i - 1, plasticity: 1, scruple: i - 1 } }));
  return { ...base, characters, world: { ...base.world, ticks: 480, events: [], communities: [{ ...g, residents: characters.map(c => c.id) }] } };
}
function train(s: AmnesiacState, count = EXCHANGES_PER_CHARACTER) {
  const steps = trainCivic(s, count); let yields = 0;
  for (;;) { const n = steps.next(); if (n.done) return { state: n.value, yields }; yields++; }
}
describe('persistent civic learning', () => {
  it('executes 10,000 initiated exchanges per character, not per world or including listening', () => {
    const { state, yields } = train(fixture());
    expect(EXCHANGES_PER_CHARACTER).toBe(10_000);
    expect(Object.values(state.world?.civic?.profiles ?? {}).map(p => p.exchanges)).toEqual([10_000, 10_000, 10_000]);
    expect(Object.values(state.world?.civic?.profiles ?? {}).reduce((n, p) => n + p.heard, 0)).toBe(30_000);
    expect(yields).toBeGreaterThan(100);
    expect(state.world?.events?.filter(e => e.kind === 'ruling')).toHaveLength(300);
    expect(state.world?.events?.filter(e => e.kind === 'ruling').every(e => e.arbitration?.proceedings?.length === 4)).toBe(true);
    const again = train(state).state;
    expect(again.world?.events).toEqual(state.world?.events);
    const restored = decodeBook(compressBook(state));
    expect(restored.world?.civic).toEqual(state.world?.civic);
    expect(restored.world?.events).toEqual(state.world?.events);
    const g = state.world?.communities[0]; if (!g) throw new Error('Missing community');
    expect(legalSystem(state, g.id).stage).toBe('court');
    expect(new Set(state.world?.events?.filter(e => e.kind === 'ruling').map(e => e.arbitration?.domain)).size).toBe(5);
    expect(state.world?.events?.filter(e => e.kind === 'custom').map(e => e.id)).toEqual([`legal:${g.id}:precedent`, `legal:${g.id}:hearings`, `legal:${g.id}:court`]);
  }, 30_000);
  it('gives linguistically adept winners much higher rewards', () => {
    expect(reasoningReward(true, 0)).toBe(4);
    expect(reasoningReward(true, 4)).toBe(52);
    expect(reasoningReward(false, 4, true)).toBe(-12);
  });
  it('lying sometimes succeeds and sometimes is exposed; listeners remember the claim, not private thoughts', () => {
    const s = fixture(), a = s.characters[0], b = s.characters[1], myth = buildMasterMyth(s), e = myth.episodes[0];
    if (!a || !b || !e) throw new Error('Missing people');
    const p = freshCivicProfile(a, myth), q = freshCivicProfile(b, myth);
    const detected = reasonExchange(a, b, p, q, e, 1, 'deceive');
    const hidden = reasonExchange(a, b, p, q, e, 99 * 512, 'deceive');
    expect(detected.exposed).toBe(true); expect(detected.success).toBe(false);
    expect(hidden.lie).toBe(true); expect(hidden.exposed).toBe(false); expect(hidden.success).toBe(true);
    expect(q.minds[0]?.observed).toBe(2);
  });
  it('favourable forms and interpretations are adopted from observed success', () => {
    const s = fixture(), a = s.characters[0], b = s.characters[1], myth = buildMasterMyth(s), e = myth.episodes[0];
    if (!a || !b || !e) throw new Error('Missing people');
    const p = freshCivicProfile(a, myth), q = freshCivicProfile(b, myth), before = q.forms.repair;
    const x = reasonExchange(a, b, p, q, e, 0, 'repair');
    expect(x.success).toBe(true); expect(q.forms.repair).toBeGreaterThan(before); expect(q.teacherId).toBe(a.id);
    expect(q.readings[0]?.fromId).toBe(a.id);
  });
  it('an arbiter’s scrutiny changes whether deceptive grounds are exposed', () => {
    const s = fixture(), a = s.characters[0], b = s.characters[1], myth = buildMasterMyth(s), e = myth.episodes[0];
    if (!a || !b || !e) throw new Error('Missing people');
    const weak = { ...b, capacities: { brawn: 0, dexterity: 0, cunning: -2, plasticity: 0, scruple: -2 } };
    const careful = { ...b, capacities: { brawn: 0, dexterity: 0, cunning: 2, plasticity: 0, scruple: 2 } };
    const attempt = (judge: CharacterCard) => reasonExchange(a, b, freshCivicProfile(a, myth), freshCivicProfile(b, myth), e, 50 * 512, 'deceive', judge);
    expect(attempt(weak).success).toBe(true);
    expect(attempt(careful).exposed).toBe(true);
    expect(attempt(careful).success).toBe(false);
  });
  it('formalizes only after both enough recorded cases and elapsed years', () => {
    expect(legalStage(100, 0)).toBe('custom');
    expect(legalStage(8, 2)).toBe('precedent');
    expect(legalStage(24, 8)).toBe('hearings');
    expect(legalStage(64, 20)).toBe('court');
  });
  it('continues on active ticks without replaying learning or discarding a pending reading', () => {
    const trained = train(fixture(), 12).state;
    if (!trained.world) throw new Error('Missing world');
    const next = growCivic({ ...trained, world: { ...trained.world, ticks: 600 } });
    expect(next.world?.civic?.profiles['a']?.exchanges).toBe(13);
    expect(next.current).toBe(trained.current);
    expect(growCivic(next)).toBe(next);
  });
  it('creates deterministic source-linked myth passes and distinct philosophical readings', () => {
    const s = fixture(), myth = buildMasterMyth(s), e = myth.episodes[2], c = s.characters[0];
    if (!e || !c) throw new Error('Missing episode');
    expect(myth).toEqual(buildMasterMyth(s));
    expect(e.passes).toHaveLength(5);
    expect(new Set(e.passes.map(p => p.lens.cite.split(' · ')[0])).size).toBe(5);
    expect(e.passes[1]?.source.text).toBe(e.passes[0]?.output);
    expect(interpretEpisode(e, 'spinoza', c).claim).not.toBe(interpretEpisode(e, 'kant', c).claim);
  });
  it('answers in play from the saved learned interpretation and attributed neighbour beliefs', () => {
    const s = train(fixture(), 40).state, c = s.characters[0]; if (!c) throw new Error('Missing resident');
    const held = s.world?.civic?.profiles[c.id]?.readings[2];
    const factual = answerDialogue(s, c, 'Why did the flood happen?', '');
    expect(factual.memory.attention?.certainty).toBe('unknown');
    expect(factual.memory.attention?.trail).toEqual([]);
    // A learned myth is a reading, never a substitute for a missing historical event.
    expect(answerDialogue(s, c, 'What is your reading of the flood myth?', '').body).toContain(held?.claim);
    expect(answerDialogue(s, c, 'Who disagrees with you?', '').body).toContain('not their private mind');
  });
});