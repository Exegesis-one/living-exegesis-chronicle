import { describe, expect, it } from 'vitest';
import { beginAmnesiac, characterName } from '../lib/amnesiac';
import { rng } from '../lib/library';
import { dialogueSpans, selectedSpan, glossQuestions } from '../lib/dialogue-gloss';
import { answerDialogue, type ConversationMemory } from '../lib/dialogue';

const s = beginAmnesiac(rng(7));
const c = s.characters.find(x => x.communityId);
if (!c) throw new Error('Missing resident');
const resident = c;
describe('speech fragment inquiries', () => {
  it('addresses the selected occurrence and rejects out-of-reply selections', () => {
    expect(selectedSpan('bone and bone', 9, 13)).toMatchObject({ text: 'bone', start: 9, end: 13 });
    expect(selectedSpan('bone', -1, 4)).toBeUndefined();
    expect(selectedSpan('bone', 0, 5)).toBeUndefined();
  });
  it('keeps exact entity IDs with nonoverlapping visible name spans', () => {
    const name = characterName(resident, 0);
    const reply = `${name} carries a hammer.`;
    const spans = dialogueSpans(s, resident, reply);
    expect(spans.find(x => x.kind === 'person')?.entityId).toBe(resident.id);
    for (let i = 1; i < spans.length; i++) {
      const current = spans[i], previous = spans[i - 1];
      if (!current || !previous) throw new Error('Missing span');
      expect(current.start).toBeGreaterThanOrEqual(previous.end);
    }
    expect(spans.every(x => reply.slice(x.start, x.end) === x.text)).toBe(true);
  });
  it('free phrases generate exact meaning inquiries, not invented origins', () => {
    const span = selectedSpan('three knots above the door', 0, 11);
    if (!span) throw new Error('Missing selection');
    expect(glossQuestions('three knots above the door', span).map(x => x.question)).toEqual(['What do you mean by “three knots”?']);
  });
  it('an old reply cannot deepen the latest reply’s evidence', () => {
    const r = answerDialogue(s, resident, 'Teach me about your work', '');
    const span = selectedSpan('bone', 0, 4);
    if (!span) throw new Error('Missing selection');
    expect(glossQuestions('bone', span, r.memory).some(q => q.id === 'reason')).toBe(false);
  });
  it('actual craft replies expose their mentioned tools even without lexical categories', () => {
    const r = answerDialogue(s, resident, 'Teach me about your work', '');
    expect(dialogueSpans(s, resident, r.memory.reply, r.memory).some(x => x.kind === 'thread')).toBe(true);
  });
  it('unknown phrase meanings do not fall into mythology or historical evidence', () => {
    const prior: ConversationMemory = { asked: '', reply: 'three knots above the door', turns: 1, recent: [] };
    const r = answerDialogue(s, resident, 'What do you mean by “three knots”?', '', prior);
    expect(r.memory.attention?.scope).toBe('DiscourseEpistemicScope');
    expect(r.memory.attention?.certainty).toBe('unknown');
    expect(r.memory.attention?.trail).toEqual([]);
    expect(r.memory.fact).toBeUndefined();
  });
  it('lexical glosses cannot become records of local possession or events', () => {
    const r = answerDialogue(s, resident, 'What do you mean by “hammer”?', '', { asked: '', reply: 'a hammer', turns: 1, recent: [] });
    expect(r.intent).toBe('definition');
    expect(r.memory.attention?.domain).toBe('discourse');
    expect(r.memory.fact).toBeUndefined();
  });
});
describe('situated glosses', () => {
  it('chained word questions never recite dictionary definitions', () => {
    const a = answerDialogue(s, resident, 'What do you mean by “holm”?', '', { asked: '', reply: 'There is no holm near here.', turns: 1, recent: [] });
    expect(a.memory.reply).not.toMatch(/I mean:/);
    const b = answerDialogue(s, resident, 'What do you mean by “river”?', '', { ...a.memory, reply: a.memory.reply + ' A river, then.' });
    expect(b.memory.reply).toMatch(/lectures on words/);
  });
});
import { describedSpan, prismQuestions, LENSES } from '../lib/dialogue-gloss';
describe('5W1H prism', () => {
  const reply = 'I learned goatherding from the widow two doors down.';
  it('highlights the specific description, not the bare role word', () => {
    const spans = dialogueSpans(s, resident, reply);
    expect(spans.some(x => x.text === 'the widow two doors down' && x.head === 'widow')).toBe(true);
    expect(spans.some(x => x.text === 'widow')).toBe(false);
  });
  it('each lens asks about the particular differently', () => {
    const span = describedSpan(reply, { start: reply.indexOf('widow'), end: reply.indexOf('widow') + 5, text: 'widow', kind: 'word' });
    const asked = LENSES.map(l => prismQuestions(s, resident, reply, span, l, 'particular')[0]?.question);
    expect(new Set(asked).size).toBe(6);
    expect(asked[5]).toContain('the widow two doors down');
  });
  it('the abstract idea is situated in the resident’s community, never a definition', () => {
    const span = describedSpan(reply, { start: reply.indexOf('widow'), end: reply.indexOf('widow') + 5, text: 'widow', kind: 'word' });
    const place = s.world?.communities.find(g => g.id === resident.communityId)?.name ?? 'here';
    for (const l of LENSES) for (const q of prismQuestions(s, resident, reply, span, l, 'customary')) {
      expect(q.question).toContain(place);
      expect(q.question).not.toMatch(/mean by/);
      const r = answerDialogue(s, resident, q.question, '', { asked: '', reply, turns: 1, recent: [] });
      expect(r.memory.reply).not.toMatch(/I mean:/);
    }
  });
});
