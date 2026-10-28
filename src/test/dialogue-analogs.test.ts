import { describe, expect, it } from 'vitest';
import { ANALOG } from '@/lib/open-sentence';
import { analogyFor, cooperativeRepair } from '@/lib/conversation-learning';
import type { CharacterCard } from '@/lib/amnesiac';
const card = (trade: string) => ({ id: 'x', entries: [{ field: 'Occupation', value: trade }] }) as unknown as CharacterCard;
describe('dialogue analogs', () => {
  it('translates mayor to arbiters and reeves', () => { expect(ANALOG['mayor']).toMatch(/arbiters/); expect(ANALOG['car']).toBeUndefined(); });
  it('grounds analogies in the speaker trade', () => {
    expect(analogyFor(card('Smith'))).toMatch(/iron/);
    expect(analogyFor(card('Scribe'))).toMatch(/^Any hand/);
  });
  it('explain repair uses the craft vehicle', () => { expect(cooperativeRepair(card('Weaver'), 'justice', 'explain')).toMatch(/weaver reads the thread/i); });
});
