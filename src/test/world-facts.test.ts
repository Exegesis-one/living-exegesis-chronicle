import { describe, expect, it } from 'vitest';
import { awaken, beginAmnesiac, characterName } from '@/lib/amnesiac';
import { factQuery, explainEvent } from '@/lib/world-facts';
import { answerDialogue } from '@/lib/dialogue';
import { recordWorldEvent } from '@/lib/events';
import { resolveIntents } from '@/lib/intent';

describe('world facts and event reasons', () => {
  const base = awaken(beginAmnesiac(() => 0.3, 60), 'Visitor', 'n', 'm');
  const people = base.characters.filter(c => c.communityId);
  const a = people[0]!, b = people[1]!;
  it('locates another resident from the model', () => {
    const f = factQuery(base, a, `Where is ${characterName(b, 0).split(' ')[0]}?`);
    expect(f?.relation).toBe('Location(person)');
    expect(f?.claim).toContain(characterName(b, 0));
  });
  it('explains a ledger event with its cause and a stance reason', () => {
    const cite = base.characters[0]!.entries[0]!.citation;
    const s = recordWorldEvent(base, { id: 'flood-x', year: 3, kind: 'flood', text: 'the river flood took the low bridge', motifs: ['water'], citation: cite, settlementId: a.communityId, witnesses: [a.id] } as never);
    const e = explainEvent(s, a, 'Why did the flood happen?');
    expect(e?.event.id).toBe('flood-x');
    expect(e?.line).toContain('low bridge');
    expect(e?.distance).toBe('witnessed');
    const r = answerDialogue(s, a, 'Why did the flood happen?', '');
    expect(r.intent).toBe('reasoned');
    expect(r.body).toContain('bridge');
  });
  it('always returns a closest move for free typing', () => {
    expect(resolveIntents('blorp the wizard').length).toBeGreaterThan(0);
    expect(resolveIntents('tell him off, the worm')[0]).toBeDefined();
  });
});
