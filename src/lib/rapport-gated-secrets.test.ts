import { describe, it, expect } from 'vitest';
import { secretOf, SECRET_TRUST, GRAVE_SECRET_TRUST } from './rapport-gated-secrets';
import { answerMove } from './discourse';

const ev = (id: string, text: string, witnesses: string[]) => ({ id, year: 1, tick: 1, kind: 'crime', text, motifs: ['power'], witnesses });
const world = (events: any[], c: any) => ({ places: [], characters: [c], world: { ticks: 0, events, buildings: [], communities: [], settlements: [] } } as any);

describe('rapport-gated secrets', () => {
  it('confesses the resident\'s own pressure deed, gated at trust 3', () => {
    const c = { id: 'a', entries: [], bonds: { player: 3 } } as any;
    const sec = secretOf(world([ev('pressure-deceit-a-4', 'A shaved a little off the weights', ['a', 'b'])], c), c);
    expect(sec.kind).toBe('own-deed'); expect(sec.threshold).toBe(SECRET_TRUST); expect(sec.createsLedgerEntry).toBe(false);
  });
  it('a grave deed needs trust 4, and stays unspoken at 3', () => {
    const c = { id: 'a', entries: [], bonds: { player: 3 } } as any;
    const s = world([ev('pressure-force-a-9', 'A set upon B in the dark and left them beaten half-senseless; no one has named the hand', ['a', 'b'])], c);
    expect(secretOf(s, c).threshold).toBe(GRAVE_SECRET_TRUST);
    expect(answerMove(s, c, 'Tell me a secret', undefined)?.intent).toBe('reserve');
    const trusted = { ...c, bonds: { player: 4 } };
    const r = answerMove(world(s.world.events, trusted), trusted, 'Tell me a secret', undefined);
    expect(r?.intent).toBe('confession'); expect(r?.body).toMatch(/It was me/);
  });
  it('the victim does not confess the deed as their own', () => {
    const b = { id: 'b', entries: [] } as any;
    expect(secretOf(world([ev('pressure-deceit-a-4', 'A shaved the weights', ['a', 'b'])], b), b).kind).toBe('witnessed');
  });
  it('confessing never writes to the ledger', () => {
    const c = { id: 'a', entries: [], bonds: { player: 5 } } as any;
    const s = world([ev('pressure-deceit-a-4', 'A shaved the weights', ['a', 'b'])], c);
    answerMove(s, c, 'Tell me a secret', undefined);
    expect(s.world.events).toHaveLength(1);
  });
});
