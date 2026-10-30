import { describe, expect, it } from 'vitest';
import { becomingOf, depletion, divergentCapacities, twinOf } from '@/lib/becoming';
import { incidentsOf } from '@/lib/upbringing';
import type { AmnesiacState, CharacterCard } from '@/lib/amnesiac';

const cite = { text: 'x', cite: 'c', note: '' } as never;
const person = (id: string, extra: Partial<CharacterCard> = {}): CharacterCard => ({ id, communityId: 'g', entries: [{ section: 'Basics', field: 'Name', value: id, points: null, citation: cite, chapter: 1 }], ...extra } as CharacterCard);

describe('twin divergence', () => {
  it('bends every capacity of the second twin away from the first', () => {
    const first = { brawn: 1, dexterity: 1, cunning: 0, scruple: -1, plasticity: 2 };
    const mean = { brawn: 0.5, dexterity: 0.5, cunning: 0.5, scruple: 0, plasticity: 1 };
    const twin = divergentCapacities(first, mean, 'born-1-twin');
    expect(twin.brawn).toBeLessThan(first.brawn);
    expect(twin.cunning).toBeGreaterThan(first.cunning);
    expect(twin.scruple).toBeGreaterThan(first.scruple);
    expect(twin.plasticity).toBeLessThan(first.plasticity);
  });

  it('gives twins opposite roles in the same childhood moment and a causal wiki section', () => {
    const kin = (sex: 'f' | 'm') => ({ lineage: 'L', generation: 1, sex, parents: ['mo', 'fa'], bornYear: 0 });
    const a = person('born-1-mo', { kin: kin('f'), bonds: { mo: 3, fa: 1 } });
    const b = person('born-1-mo-twin', { kin: kin('m'), bonds: { mo: 1, fa: 3 } });
    const s = { characters: [person('mo', { bonds: { 'born-1-mo': 3, 'born-1-mo-twin': 1 } }), person('fa'), a, b], places: [], journal: [], world: { ticks: 400, infill: [], communities: [{ id: 'g', residents: ['mo', 'fa', a.id, b.id] }] } } as unknown as AmnesiacState;
    expect(twinOf(s, a)?.id).toBe(b.id);
    const ia = incidentsOf(s, a).find(i => i.withId === b.id), ib = incidentsOf(s, b).find(i => i.withId === a.id);
    expect(ia && ib).toBeTruthy();
    expect(ia!.quirk).not.toBe(ib!.quirk);
    const sec = becomingOf(s, a).find(x => x.label === 'The other twin');
    expect(sec?.lines.some(l => /favoured this one/.test(l))).toBe(true);
  });
});

describe('harvest feedback', () => {
  it('marks a resource spent once its residents have worked it hard', () => {
    const log = Array.from({ length: 4 }, (_, i) => ({ tick: i, kind: 'environment', text: 'Gathered timber from Oak through woodcutter\'s work' }));
    const s = { characters: [person('a', { life: { log } as never }), person('b', { life: { log } as never })], world: { communities: [{ id: 'g', residents: ['a', 'b'] }] } } as unknown as AmnesiacState;
    expect(depletion(s, 'g', 'Oak')).toBe(1);
    expect(depletion(s, 'g', 'Ash')).toBe(0);
  });
});
