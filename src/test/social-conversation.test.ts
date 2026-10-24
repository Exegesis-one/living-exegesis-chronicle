import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { lifeOf } from '../lib/livelihood';
import { parseSpeech, answerDialogue } from '../lib/dialogue';
import { appraiseSpeech, mindOf } from '../lib/mind';
import { askOwnQuestion, openDispute } from '../lib/dispute';
import { openCouncil, councilRound, adjournCouncil } from '../lib/council';

const state = beginAmnesiac(rng(7));
const original = state.characters.find(c => c.communityId);
if (!original) throw new Error('Opening resident required');
const resident = { ...original, bonds: { ...original.bonds, player: 0 }, life: { ...lifeOf(original), food: 0, morale: 3, stores: {} } };
const s = { ...state, characters: state.characters.map(c => c.id === resident.id ? resident : c) };

describe('social act × subject × participant stance', () => {
  it('separates the reported food offer from a request for food', () => {
    expect(parseSpeech('i have food for you')).toMatchObject({ act: 'offer', category: 'commissive', topic: 'food', direction: 'player-to-resident', target: 'food' });
    expect(parseSpeech('you want some food')).toMatchObject({ act: 'offer', topic: 'food', direction: 'player-to-resident' });
    expect(parseSpeech('u got sandwitch?')).toMatchObject({ act: 'request', category: 'directive', topic: 'food', direction: 'resident-to-player' });
  });
  it('recognises evidence as a social act for unrelated subjects', () => {
    for (const text of ['I know who stole the bell.', "I found your brother's knife.", 'I can prove the flood never happened.']) {
      expect(parseSpeech(text).act).toBe('evidence');
      const answer = answerDialogue(s, resident, text, '');
      expect(answer.memory.social?.move).toMatchObject({ act: 'evidence', status: 'unverified', awaiting: 'source' });
      expect(answer.memory.fact).toBeUndefined();
    }
  });
  it('recognises challenges, confessions and performatives without a food rule', () => {
    expect(parseSpeech('I think your myth is wrong.')).toMatchObject({ act: 'challenge', topic: 'custom' });
    expect(parseSpeech('I stole the bell.').act).toBe('confession');
    expect(parseSpeech('I promise to bring grain.')).toMatchObject({ act: 'promise', category: 'commissive' });
    expect(parseSpeech('I declare the meeting open.')).toMatchObject({ act: 'declaration', category: 'declarative' });
  });
  it('does not turn negated giving into an offer', () => {
    expect(parseSpeech('I have no food for you.').act).not.toBe('offer');
    expect(parseSpeech("I can't give you food.").act).not.toBe('offer');
  });
  it('weighs needs and trust rather than only job or topic', () => {
    const hungry = { ...mindOf(s, resident), temperament: 'patient' as const };
    expect(appraiseSpeech(hungry, parseSpeech('I have food for you.'))).toMatchObject({ attitude: 'gratitude', stake: 'urgent', need: 'food' });
    expect(appraiseSpeech({ ...hungry, trust: -2 }, parseSpeech('I have food for you.')).attitude).toBe('suspicion');
    expect(appraiseSpeech(hungry, parseSpeech('I have food for you if you waive the toll.')).attitude).toBe('suspicion');
    expect(appraiseSpeech(hungry, parseSpeech('I will hurt you.')).attitude).toBe('resentment');
    expect(appraiseSpeech(hungry, parseSpeech('I apologize.'), 'resentment').attitude).toBe('forgiveness');
  });
  it('keeps an offer and its returning question across serialization and why', () => {
    const a = askOwnQuestion(s, resident.id, 'i have food for you');
    const restored = JSON.parse(JSON.stringify(a.state));
    const b = askOwnQuestion(restored, resident.id, 'why?');
    const memory = b.state.characters.find(c => c.id === resident.id)?.recollections?.at(-1)?.conversation;
    expect(memory?.social?.move).toMatchObject({ act: 'offer', topic: 'food', target: 'food', status: 'offered' });
    expect(memory?.turns).toBe(2);
    expect(memory?.fact).toBeUndefined();
    expect(b.state.characters.find(c => c.id === resident.id)?.life?.stores).toEqual({});
  });
  it('retains terms and uncertainty instead of creating gifts or accepting asserted evidence', () => {
    const offered = answerDialogue(s, resident, 'I have food for you.', '');
    const gift = answerDialogue(s, resident, 'It is a gift, nothing in return.', '', offered.memory);
    expect(gift.memory.social?.move).toMatchObject({ status: 'offered', awaiting: 'terms', topic: 'food' });
    expect(gift.memory.social?.move?.terms).toBe('it is a gift nothing in return');
    const evidence = answerDialogue(s, resident, 'I know who stole the bell.', '');
    const source = answerDialogue(s, resident, 'I saw him yesterday.', '', evidence.memory);
    expect(source.memory.social?.move?.status).toBe('unverified');
    expect(source.memory.social?.move?.proposition).toBe('i know who stole the bell');
    expect(source.memory.social?.move?.account).toBe('i saw him yesterday');
    expect(source.memory.fact).toBeUndefined();
  });
  it('keeps an unresolved social move when the resident is visited again', () => {
    const a = answerDialogue(s, resident, 'I have food for you.', '');
    const b = answerDialogue(s, resident, 'Hello', '', JSON.parse(JSON.stringify(a.memory)));
    expect(b.memory.social?.move).toEqual(a.memory.social?.move);
  });
  it('remembers withdrawal rather than relying on an abandoned offer', () => {
    const a = answerDialogue(s, resident, 'I have food for you.', '');
    const b = answerDialogue(s, resident, 'Never mind, I have no food.', '', a.memory);
    expect(b.memory.social?.move?.status).toBe('withdrawn');
  });
  it('councils use the same offer reasoning and retain it on adjournment', () => {
    const asker = s.characters.find(c => c.questions?.length);
    const question = asker?.questions?.[0];
    if (!asker || !question) throw new Error('Opening council required');
    const dispute = openDispute(s, asker.id, question.id);
    if (!dispute) throw new Error('Opening dispute required');
    const council = councilRound(s, dispute, openCouncil(dispute), 'ask', 'I have food for you.', asker.id);
    expect(council.conversations?.[asker.id]?.social?.move?.act).toBe('offer');
    expect(council.log.find(l => l.round === 1 && l.speakerId === asker.id)?.kind).toBe('question');
    const saved = adjournCouncil(s, dispute, council);
    expect(saved.characters.find(c => c.id === asker.id)?.recollections?.some(r => r.conversation?.social?.move?.act === 'offer')).toBe(true);
  });
});