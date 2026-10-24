import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { lifeOf } from '../lib/livelihood';
import { parseSpeech, answerDialogue } from '../lib/dialogue';
import { askOwnQuestion, openDispute } from '../lib/dispute';
import { openCouncil, councilRound, adjournCouncil } from '../lib/council';

const s = beginAmnesiac(rng(7));
const c = s.characters.find(x => x.communityId);
if (!c) throw new Error('Opening world must have residents');
const resident = c;

describe('contextual conversation rules', () => {
  it('food requests take priority over general curiosity and imperfect spelling', () => {
    expect(parseSpeech('you got sandwich?').act).toBe('food');
    expect(parseSpeech('u got sandwitch?').act).toBe('food');
    expect(parseSpeech('Eat for fun').act).toBe('comment');
  });
  it('proof and meta remarks are distinct speech acts', () => {
    expect(parseSpeech('prove it').act).toBe('proof');
    expect(parseSpeech('you said that').act).toBe('repeat');
    expect(parseSpeech('what specifically').act).toBe('detail');
    expect(parseSpeech('ok').act).toBe('acknowledge');
  });
  it('reads actual stores without making or transferring food', () => {
    const hungry = { ...resident, life: { ...lifeOf(resident), stores: {} } };
    const a = answerDialogue(s, hungry, 'you got sandwich?', '');
    expect(a.memory.fact).toEqual({ topic: 'food', claim: 'My food stores are empty', source: 'observed' });
    const stocked = { ...hungry, life: { ...hungry.life, stores: { fish: 3 } } };
    expect(answerDialogue(s, stocked, 'you got sandwich?', '').memory.fact?.claim).toBe('I have 3 measures of fish');
    expect(stocked.life.stores.fish).toBe(3);
  });
  it('keeps the previous claim and its source across questions and serialized saves', () => {
    const a = askOwnQuestion(s, resident.id, 'what do you remember?');
    const restored = JSON.parse(JSON.stringify(a.state));
    const b = askOwnQuestion(restored, resident.id, 'prove it');
    const cm = b.state.characters.find((x: typeof resident) => x.id === resident.id)?.recollections?.at(-1)?.conversation;
    expect(cm?.fact?.claim).toBe(resident.memory?.text);
    expect(cm?.fact?.source).toBe('remembered');
    expect(cm?.turns).toBe(2);
  });
  it('unknown nouns do not silently become myth claims', () => {
    const a = answerDialogue(s, resident, 'dipper', '');
    expect(a.memory.fact).toBeUndefined();
    expect(a.intent).toBe('comment');
    expect(a.body).not.toMatch(/I do not know what you mean/);
  });
  it('council uses the same claim across rounds and saves it on adjournment', () => {
    const asker = s.characters.find(x => x.questions?.length);
    const question = asker?.questions?.[0];
    if (!asker || !question) throw new Error('Missing opening dispute');
    const d = openDispute(s, asker.id, question.id);
    if (!d) throw new Error('Missing dispute');
    const a = councilRound(s, d, openCouncil(d), 'ask', 'what do you remember?', asker.id);
    const b = councilRound(s, d, a, 'ask', 'prove it', asker.id);
    expect(b.conversations?.[asker.id]?.fact).toEqual(a.conversations?.[asker.id]?.fact);
    expect(b.conversations?.[asker.id]?.turns).toBe(2);
    expect(b.log.filter(l => l.round === 2).map(l => l.speakerId)).toEqual(['player', d.askerId, ...(d.interjectorId ? [d.interjectorId] : [])]);
    const saved = adjournCouncil(s, d, b);
    expect(saved.characters.find(x => x.id === asker.id)?.recollections?.some(r => r.conversation?.turns === 2)).toBe(true);
  });
});
