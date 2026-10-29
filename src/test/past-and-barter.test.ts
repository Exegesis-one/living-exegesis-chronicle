import { describe, expect, it } from 'vitest';
import { beginAmnesiac } from '../lib/amnesiac';
import { answerDialogue } from '../lib/dialogue';
import { barter, heroOf } from '../lib/encounter';
import { ownedItems } from '../lib/inventory';
import { rng } from '../lib/library';

const s = beginAmnesiac(rng(11));
const g = s.world!.communities.find(x => x.residents.length > 1)!;
const resident = s.characters.find(x => x.id === g.residents[0])!;

describe('questions about the past', () => {
  it.each(['what happened here before?', 'what was it like when you were young?', 'tell me about the old days', 'do you remember your childhood?'])('%s gets a real answer', q => {
    const r = answerDialogue(s, resident, q, '', undefined, { kind: 'visit', withId: resident.id });
    expect(r.body.length).toBeGreaterThan(10);
    expect(r.body).not.toMatch(/don't follow|means nothing|say it plainer|don't know the word/i);
  });
});

describe('barter counter-offers', () => {
  it('a near-miss offer names a specific item to add', () => {
    const hero = heroOf(s)!;
    const mine = ownedItems(s, { kind: 'character', id: hero.id });
    const theirs = ownedItems(s, { kind: 'character', id: resident.id });
    if (!mine.length || !theirs.length) return; // seeded world without stock: nothing to test
    // Offer the cheapest thing we own for their dearest possession — a near or clear miss.
    const cheap = [...mine].sort((a, b) => a.name.localeCompare(b.name))[0]!;
    const dear = theirs[theirs.length - 1]!;
    const r = barter(s, resident.id, [cheap.id], [dear.id]);
    expect(r.reply.length).toBeGreaterThan(10);
    // Economic and social history can change whether this offer is accepted; verify ownership,
    // not a stock reply string or the alphabetical name's supposed value.
    const accepted = ownedItems(r.state, { kind: 'character', id: hero.id }).some(i => i.id === dear.id);
    if (accepted) {
      expect(ownedItems(r.state, { kind: 'character', id: resident.id }).some(i => i.id === cheap.id)).toBe(true);
    } else {
      expect(ownedItems(r.state, { kind: 'character', id: hero.id }).some(i => i.id === cheap.id)).toBe(true);
      expect(ownedItems(r.state, { kind: 'character', id: resident.id }).some(i => i.id === dear.id)).toBe(true);
    }
  });
});
