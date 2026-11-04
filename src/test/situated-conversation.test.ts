import { describe, expect, it } from 'vitest';
import { awaken, beginAmnesiac } from '@/lib/amnesiac';
import { answerDialogue } from '@/lib/dialogue';
import { openReply, associateLine } from '@/lib/open-sentence';
import { mindOf } from '@/lib/mind';
import { parley, freshParley } from '@/lib/parley';
import { presenceMove } from '@/lib/situated-conversation';
import { activityOf } from '@/lib/pastime';
import { askOwnQuestion } from '@/lib/dispute';

describe('language moves in a shared activity', () => {
  const s = awaken(beginAmnesiac(() => 0.3, 60), 'Visitor', 'n', 'm');
  // Founders now take work from their ground, so pick an even-tempered working resident rather than the first one.
  const resident = s.characters.find(c => c.communityId && mindOf(s, c).temperament !== 'irritable' && activityOf(s, c).working) ?? s.characters.find(c => c.communityId);
  if (!resident) throw new Error('Expected a resident');
  const c = { ...resident, bonds: { ...resident.bonds, player: 2 } };
  it('distinguishes joining someone from recruiting them', () => {
    for (const text of ['Can I join you?', 'May I sit with you?', 'Would you mind me keeping you company?']) {
      expect(presenceMove(text)).toBe('permission');
    }
    expect(presenceMove('Will you join me?')).toBeUndefined();
    expect(presenceMove('Can I join your army?')).toBeUndefined();
  });
  it('keeps permission, acceptance and reasons on the same activity', () => {
    const a = answerDialogue(s, c, 'Can I join you?', '');
    expect(a.intent).toBe('presence');
    expect(a.memory.presence?.allowed).toBe(true);
    const b = answerDialogue(s, c, 'okay', '', a.memory);
    expect(b.memory.presence?.accepted).toBe(true);
    const d = answerDialogue(s, c, 'why?', '', b.memory);
    expect(d.intent).toBe('presence');
    expect(d.memory.presence?.activity).toEqual(a.memory.presence?.activity);
    expect(answerDialogue(s, c, 'what now?', '', d.memory).intent).toBe('presence');
    expect(answerDialogue(s, c, 'goodbye', '', d.memory).memory.presence).toBeUndefined();
  });
  it('respects refusal rather than treating yes as consent', () => {
    const hostile = { ...c, bonds: { player: -2 } };
    const a = answerDialogue(s, hostile, 'Can I join you?', '');
    const b = answerDialogue(s, hostile, 'yes', '', a.memory);
    expect(b.memory.presence?.allowed).toBe(false);
    expect(b.memory.presence?.accepted).toBe(false);
  });
  it('retains shared presence through the actual visit entry point and saved memory', () => {
    const world = { ...s, characters: s.characters.map(x => x.id === c.id ? c : x) };
    const a = askOwnQuestion(world, c.id, 'Can I join you?');
    const b = askOwnQuestion(JSON.parse(JSON.stringify(a.state)), c.id, 'okay');
    const saved = b.state.characters.find(x => x.id === c.id)?.recollections?.at(-1)?.conversation;
    expect(saved?.presence?.accepted).toBe(true);
    expect(askOwnQuestion(b.state, c.id, 'why?').state.characters.find(x => x.id === c.id)?.recollections?.at(-1)?.conversation?.presence?.activity).toEqual(saved?.presence?.activity);
  });
  it('does not let a stale bargaining frame capture shared presence', () => {
    const before = JSON.stringify(s);
    const r = parley(s, c.id, 'Can I join you?', { ...freshParley(), frame: 'recruitment' });
    expect(r.handled).toBe(false);
    expect(r.state).toBe(s);
    answerDialogue(s, c, 'Can I join you?', '');
    expect(JSON.stringify(s)).toBe(before);
  });
  it('never turns unknown social language into lexical associations', () => {
    expect(associateLine(s, c, 'join', 'herding', 'seed')).toBeUndefined();
    for (const text of ['Could we spend some time together?', 'I am not sure what to say', 'Can I join you?']) {
      expect(openReply(s, c, mindOf(s, c), text).join(' ')).not.toMatch(/puts me in mind|Nearest I come|by way of|runs to/);
    }
  });
});
describe('open prompts and craft reasons during shared work', () => {
  const s = awaken(beginAmnesiac(() => 0.42, 60), 'Scholar', 'n', 'm');
  const r = s.characters.find(c => c.communityId && mindOf(s, c).temperament !== 'irritable' && activityOf(s, c).working) ?? s.characters.find(c => c.communityId);
  if (!r) throw new Error('Expected a resident');
  const c = { ...r, bonds: { ...r.bonds, player: 2 } };
  it('treats "Could I help you?" as answering the hand-or-company question', () => {
    const a = answerDialogue(s, c, 'Can I join you?', '');
    if (!a.memory.presence?.activity.working) return;
    expect(a.memory.presence.prompt).toBe('hand-or-company');
    const b = answerDialogue(s, c, 'Could I help you?', '', a.memory);
    expect(b.body).not.toMatch(/offering a hand, or wanting company/);
    expect(b.memory.presence?.helping).toBe(true);
    expect(answerDialogue(s, c, 'just company', '', a.memory).memory.presence?.accepted).toBe(true);
  });
  it('answers "why that way" from the work method, not childhood beliefs', () => {
    const a = answerDialogue(s, c, 'Can I join you?', '');
    if (!a.memory.presence?.activity.working) return;
    const b = answerDialogue(s, c, 'Why do you do it that way?', '', a.memory);
    expect(b.body).toMatch(/^“Because /);
    expect(b.body).not.toMatch(/when I was \d/);
  });
});
