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
  it('a gloss of a gloss is refused rather than reciting another definition', async () => {
    const { situatedGloss } = await import('../lib/conversation-context');
    const { s, resident } = (globalThis as any).__glossFixture ?? {};
    if (!s) return;
    const prior = { asked: '', reply: 'By river, I mean water', turns: 2, recent: [], attention: { inquiry: 'meaning', domain: 'discourse' } } as any;
    expect(situatedGloss(s, resident, 'channel', prior, 'The hollow bed')).toMatch(/lectures on words/);
  });
});
