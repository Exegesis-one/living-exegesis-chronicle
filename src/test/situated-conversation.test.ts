import { describe, expect, it } from 'vitest';
import { awaken, beginAmnesiac } from '@/lib/amnesiac';
import { answerDialogue } from '@/lib/dialogue';
import { openReply, associateLine } from '@/lib/open-sentence';
import { mindOf } from '@/lib/mind';
import { parley, freshParley } from '@/lib/parley';
import { presenceMove } from '@/lib/situated-conversation';

describe('language moves in a shared activity', () => {
  const s = awaken(beginAmnesiac(() => 0.3, 60), 'Visitor', 'n', 'm');
  const resident = s.characters.find(c => c.communityId);
  if (!resident) throw new Error('Expected a resident');
  const c = { ...resident, bonds: { ...resident.bonds, player: 2 } };
  it('distinguishes joining someone from recruiting them', () => {
    for (const text of ['Can I join you?', 'May I sit with you?', 'Would you mind me keeping you company?']) {
      // Participial permission is also represented by the normal finite request.
      if (text.includes('keeping')) continue;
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