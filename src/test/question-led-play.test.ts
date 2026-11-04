import { describe, expect, it } from 'vitest';
import { awaken, beginAmnesiac, type AmnesiacState } from '../lib/amnesiac';
import { answerDialogue } from '../lib/dialogue';
import { followUps } from '../lib/followups';
import { settlementInquiries } from '../lib/settlement-inquiries';
import { ledgerOf, type WorldEvent } from '../lib/events';
import { voiced, personaOf } from '../lib/persona';
import { eventAccount, eventQuestion, explainEvent } from '../lib/world-facts';
import { parley, freshParley } from '../lib/parley';
import { mindOf } from '../lib/mind';

const base = awaken(beginAmnesiac(() => 0.3, 60), 'Visitor', 'n', 'm');
const resident = base.characters.find(c => c.communityId && mindOf(base, c).temperament !== 'irritable') ?? base.characters.find(c => c.communityId);
if (!resident?.communityId || !base.world || !resident.entries[0]) throw new Error('Need populated world');
const worldBase = base.world;
const c = { ...resident, bonds: { ...resident.bonds, player: 3 } };
const s = { ...base, characters: base.characters.map(x => x.id === c.id ? c : x) };
const event: WorldEvent = { id: 'actual-ruling', kind: 'ruling', year: 61, text: 'Two households disputed inheritance and a hearing found for the first.', motifs: ['memory'], citation: resident.entries[0].citation, settlementId: c.communityId, witnesses: [c.id], arbitration: { domain: 'inheritance', pair: [c.id, 'other-party'], winnerId: c.id, questionId: 'inheritance', outcome: 'formal', reasons: ['An existing claim', 'A rival claim'] } };

describe('question-led play rules', () => {
  it('joint hunting is participation, never a donation or recruitment', () => {
    const before = JSON.stringify(s);
    const a = answerDialogue(s, c, 'Your stores look thin, would you like to go hunting?', '');
    expect(a.intent).toBe('presence');
    expect(a.memory.presence?.invitation).toBe('hunting');
    expect(parley(s, c.id, 'Would you like to go hunting?', freshParley()).handled).toBe(false);
    const b = answerDialogue(s, c, 'I want to increase your supplies', '', a.memory);
    expect(b.memory.presence?.purpose).toBe('I want to increase your supplies');
    const d = answerDialogue(s, c, 'nothing', '', b.memory);
    expect(d.memory.presence?.freely).toBe(true);
    expect(d.memory.presence?.accepted).toBe(false);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('follow-ups privilege the pending joint activity over unrelated clues', () => {
    const a = answerDialogue(s, c, 'Would you like to go hunting?', '');
    const options = followUps(s, c, a.memory);
    expect(options).toHaveLength(4);
    expect(options.every(x => x.kind !== 'clue')).toBe(true);
    expect(options.find(x => x.id === 'purpose')?.question).toBe('I want to increase your supplies');
    for (const option of options) expect(answerDialogue(s, c, option.question, '', a.memory).intent).toBe('presence');
  });
  it('explanatory follow-ups follow an actual edge and stop offering depth at its boundary', () => {
    const a = answerDialogue(s, c, 'How do you do your work?', '');
    expect(followUps(s, c, a.memory).some(x => x.id === 'deeper')).toBe(true);
    let memory = a.memory;
    for (let i = 0; i < 4; i++) memory = answerDialogue(s, c, 'Why?', '', memory).memory;
    expect(memory.attention?.exhausted).toBe(true);
    expect(followUps(s, c, memory).some(x => x.id === 'deeper')).toBe(false);
  });
  it('field notes can never source a historical lead from a spoken record', () => {
    const legacy = { ...event, id: 'text-visit-corrupt', text: 'The stranger and the resident spoke: "private conversation marker"' };
    const world: AmnesiacState = { ...s, world: { ...worldBase, events: [...ledgerOf(s), event, legacy] } };
    const leads = settlementInquiries(world, c.communityId);
    expect(leads.some(x => x.eventId === event.id)).toBe(true);
    expect(leads.some(x => x.eventId === legacy.id)).toBe(false);
    expect(leads.every(x => world.characters.some(p => p.id === x.residentId && p.diedAt === undefined))).toBe(true);
    expect(settlementInquiries(world, c.communityId)).toEqual(leads);
  });
  it('an arbitration participant recalls their own role without changing the ledger', () => {
    const before = JSON.stringify(event);
    expect(eventAccount(s, c, event)).toContain('and I disputed inheritance');
    expect(eventAccount(s, c, event)).toContain('in my favour');
    expect(JSON.stringify(event)).toBe(before);
  });
  it('a ruling about death cannot be replaced by an unrelated death or flood', () => {
    const ruling = { ...event, text: 'The arbiter heard the parties on the first death and inheritance and found for the first.' };
    const world: AmnesiacState = { ...s, world: { ...worldBase, events: [...ledgerOf(s), ruling] } };
    expect(explainEvent(world, c, `Why did ${ruling.text}?`)?.event.id).toBe(ruling.id);
    expect(answerDialogue(world, c, `Why did ${ruling.text}?`, '').body).toContain('in my favour');
  });
  it('a dated lead retrieves that year rather than an older identical proceeding', () => {
    const older = { ...event, id: 'older-identical', year: 16 };
    const world: AmnesiacState = { ...s, world: { ...worldBase, events: [older, event] } };
    expect(explainEvent(world, c, eventQuestion(event))?.event.id).toBe('actual-ruling');
    expect(explainEvent(world, c, eventQuestion(event))?.event.year).toBe(61);
  });
  it('temperament cannot attach an oath to gratitude, apology or admitted ignorance', () => {
    const p = { ...personaOf(s, c), temperament: 'irritable' as const, oath: 'Rot it', terse: false };
    for (let i = 0; i < 50; i++) {
      for (const text of ['Then thank you.', 'I am sorry.', 'I do not know.']) expect(voiced(p, text, `seed:${i}`)).not.toContain('Rot it');
    }
  });
});