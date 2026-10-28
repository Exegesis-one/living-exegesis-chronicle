import { describe, expect, it } from 'vitest';
import { beginAmnesiac, type CharacterCard } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { answerDialogue, tradeObject, type ConversationMemory } from '../lib/dialogue';
import { lessonTurn, startLesson } from '../lib/instruction';
import { explainEvent } from '../lib/world-facts';
import { councilRound, openCouncil } from '../lib/council';
import { openDispute, resolveDispute } from '../lib/dispute';

const base = beginAmnesiac(rng(7));
const found = base.characters.find(c => c.communityId);
if (!found) throw new Error('No resident');
const resident: CharacterCard = { ...found, entries: found.entries.map(e => e.field === 'Occupation' ? { ...e, value: 'Salt boiler' } : e) };
const s = { ...base, characters: base.characters.map(c => c.id === resident.id ? resident : c) };

describe('context before classification', () => {
  it('why follows the work process and stops instead of jumping to civilisation', () => {
    const a = answerDialogue(s, resident, 'Teach me about your work', '');
    const b = answerDialogue(s, resident, 'Why?', '', a.memory);
    const c = answerDialogue(s, resident, 'Why?', '', b.memory);
    const end = answerDialogue(s, resident, 'Why?', '', c.memory);
    expect(a.memory.attention?.domain).toBe('work');
    expect(b.memory.attention?.trail[b.memory.attention.cursor]?.id).toBe('work:failure');
    expect(c.memory.attention?.trail[c.memory.attention.cursor]?.id).toBe('work:test');
    expect(end.memory.attention?.exhausted).toBe(true);
    expect(end.memory.attention?.depth).toBe(2);
    expect(end.memory.attention?.certainty).toBe('unknown');
    expect(end.memory.attention?.trail.some(n => n.layer === 'mythic')).toBe(false);
  });
  it('method and origin are distinct inquiries, and origins do not fabricate teacher motives', () => {
    const work = answerDialogue(s, resident, 'What is vital to your work?', '');
    const origin = answerDialogue(s, resident, 'Who taught you that?', '', work.memory);
    expect(origin.memory.attention?.inquiry).toBe('origin');
    expect(origin.memory.attention?.layer).toBe('personal');
    const end = answerDialogue(s, resident, 'Why?', '', origin.memory);
    expect(end.memory.attention?.exhausted).toBe(true);
    expect(end.memory.attention?.depth).toBe(0);
  });
  it('attention and an unfinished inquiry survive serialization', () => {
    const a = answerDialogue(s, resident, 'What is vital to your work?', '');
    const prior: ConversationMemory = JSON.parse(JSON.stringify(a.memory));
    const b = answerDialogue(s, resident, 'Why?', '', prior);
    expect(b.memory.attention?.object).toBe(prior.attention?.object);
    expect(b.memory.attention?.depth).toBe(1);
  });
  it('repair restores the suspended inquiry rather than choosing a new belief', () => {
    const a = answerDialogue(s, resident, 'What is vital to your work?', '');
    const origin = answerDialogue(s, resident, 'Who taught you that?', '', a.memory);
    const repair = answerDialogue(s, resident, 'No, I meant the earlier question', '', origin.memory);
    expect(repair.memory.attention?.inquiry).toBe('method');
    expect(repair.memory.attention?.depth).toBe(0);
  });
  it('prepositions and people cannot become trade goods', () => {
    for (const q of ['trade with me', 'barter with you', 'exchange for coin', 'sell to me']) expect(tradeObject(q)).toBeUndefined();
    expect(tradeObject('sell me a shirt')).toBe('shirt');
    expect(tradeObject('buy a needle')).toBe('needle');
  });
  it('locality and witness bonuses cannot make an unrelated why into an event query', () => {
    expect(explainEvent(s, resident, 'Why do you use bone?')).toBeUndefined();
    expect(explainEvent(s, resident, 'Why?')).toBeUndefined();
  });
  it('lessons use the same finite trail without awarding skills for repeated why', () => {
    let lesson = startLesson(resident).lesson;
    for (const q of ['What is vital to your work?', 'Why?', 'Why?', 'Why?']) {
      const r = lessonTurn(s, resident.id, q, lesson);
      lesson = r.lesson;
      expect(r.learned).toBeUndefined();
    }
    expect(lesson.attention?.exhausted).toBe(true);
    expect(lesson.insight).toBe(0);
  });
  it('a selected council speaker alone answers, and unsupported proof stays unknown', () => {
    const asker = s.characters.find(c => c.questions?.length);
    const question = asker?.questions?.[0];
    if (!asker || !question) throw new Error('No dispute');
    const d = openDispute(s, asker.id, question.id);
    if (!d) throw new Error('No council');
    const round = councilRound(s, d, openCouncil(d), 'ask', 'What evidence do you have?', asker.id);
    expect(round.log.filter(l => l.round === 1).map(l => l.speakerId)).toEqual(['player', asker.id]);
    expect(round.conversations?.[asker.id]?.attention?.domain).toBe('case');
    const resolved = resolveDispute(s, d, 'asker', 'The timber remains with the petitioner.');
    expect(resolved.state.characters.find(c => c.id === asker.id)?.recollections?.at(-1)?.stance).toBe('favoured');
    expect(resolveDispute(resolved.state, d, 'asker').state).toBe(resolved.state);
  });
});