import { describe, it, expect } from 'vitest';
import { placeInquiry } from '@/lib/place-speech';
import { chronicleYear, type AmnesiacState, type CharacterCard, type SettlementBuilding } from '@/lib/amnesiac';

const ticks = 400, now = chronicleYear(ticks);
const hall: SettlementBuilding = { id: 'h', communityId: 'g', builderId: 'p', name: 'Copper Vat', kind: 'hall', description: '', citation: { cite: 'c' } as never, x: 0, y: 0, progress: 3, startedTick: 0, completedTick: 1, chapter: 1, use: 'brewery',
  epochs: [{ use: 'chapel', name: 'Copper Vat', builderId: 'p', year: now - 70, tick: 0, mode: 'built' }, { use: 'brewery', name: 'Copper Vat', builderId: 'q', year: now - 30, tick: 5, mode: 'reclaimed' }] };
const person = (age: number): CharacterCard => ({ id: `p${age}`, communityId: 'g', entries: [], kin: { lineage: 'L', generation: 1, sex: 'f', bornYear: now - age } });
const s = { world: { ticks, infill: [], communities: [], buildings: [hall] }, characters: [] } as unknown as AmnesiacState;

describe('dislocated voice', () => {
  it('a child knows only the current use', () => expect(placeInquiry(s, person(12), 'meet me at the Copper Vat')!.known.use).toBe('brewery'));
  it('an adult who saw the change names the earlier use', () => expect(placeInquiry(s, person(45), 'the Copper Vat?')!.body).toMatch(/chapel when I was small/));
  it('an elder denies the current use', () => expect(placeInquiry(s, person(80), 'what is the brewery?')!.body).toMatch(/never a brewery.*chapel/));
});
