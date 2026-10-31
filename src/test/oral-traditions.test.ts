import { describe, expect, it } from 'vitest';
import { emptyAmnesiac, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { oralTraditions } from '@/lib/oral-traditions';
import { incidentsOf } from '@/lib/upbringing';

const cit = { cite: 'x', text: 'x', note: '' } as never;
const person = (id: string, bornYear: number): CharacterCard => ({ id, communityId: 'g1', entries: [{ section: 'Basics', field: 'Name', value: `Name ${id}`, points: null, citation: cit, chapter: 1 }], kin: { lineage: 'L', generation: 1, sex: 'f', bornYear } });
function world(people: CharacterCard[], events: { id: string; year: number; kind: string; text: string; witnesses?: string[] }[], buildings = true): AmnesiacState {
  return { ...emptyAmnesiac(), characters: people, world: { ticks: 120, events: events.map(e => ({ motifs: [], citation: cit, settlementId: 'g1', ...e })),
    communities: [{ id: 'g1', name: 'Marshend', siteId: 's1', residents: people.map(p => p.id), customs: [], visits: 0 }],
    infill: [{ id: 's1', x: 40, y: 40, name: 'Marshend', terrain: 'marsh', anchors: [], rule: '' }],
    buildings: buildings ? [{ id: 'b1', communityId: 'g1', name: 'The Mill', completedTick: 1 }] : [] } as never };
}

describe('oral traditions', () => {
  it('binds a real flood to a threshold taboo naming a real building', () => {
    const s = world([person('w', -40)], [{ id: 'e1', year: 5, kind: 'flood', text: 'the water came up', witnesses: ['w'] }, { id: 'e2', year: 90, kind: 'harvest', text: 'x' }]);
    const t = oralTraditions(s, 'g1').find(x => x.eventId === 'e1')!;
    expect(t.clusterId).toBe('threshold-sanctuary');
    expect(t.words).toContain('mill');
    expect(t.witnessIds).toEqual(['w']);
  });
  it('loses the reason before the form', () => {
    const fresh = world([], [{ id: 'e1', year: 80, kind: 'flood', text: 'the water came up' }, { id: 'n', year: 90, kind: 'birth', text: 'x' }]);
    const old = world([], [{ id: 'e1', year: 10, kind: 'flood', text: 'the water came up' }, { id: 'n', year: 90, kind: 'birth', text: 'x' }]);
    const a = oralTraditions(fresh, 'g1')[0]!, b = oralTraditions(old, 'g1')[0]!;
    expect(a.reasonState).toBe('fresh'); expect(a.reason).toContain('year 80');
    expect(b.reasonState).toBe('bare'); expect(b.reason).not.toContain('water');
    expect(b.words).toBe(a.words);
  });
  it('a child who heard the tradition carries a quirk sourced from it, taught by the witness', () => {
    const s = world([person('w', -40), person('kid', 0)], [{ id: 'e1', year: -10, kind: 'flood', text: 'the water came up', witnesses: ['w'] }]);
    const inc = incidentsOf(s, s.characters[1]!);
    const t = inc.find(i => i.source?.kind === 'tradition')!;
    expect(t.withId).toBe('w');
    expect(t.quirk).toContain('mill');
  });
  it('never invents peers or placeholder places', () => {
    const s = world([person('lonely', 50)], [], false);
    for (const i of incidentsOf(s, s.characters[0]!)) {
      expect(/cousin|miller's boy|pedlar's child|end house/.test(i.text + i.quirk)).toBe(false);
      expect(i.withId).toBeUndefined();
    }
  });
});
