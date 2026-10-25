import { describe, expect, it } from 'vitest';
import { emptyAmnesiac, type AmnesiacState, type CharacterCard } from '@/lib/amnesiac';
import { ambitionOf, incidentsOf, meetingBetween, wornFigure } from '@/lib/upbringing';
import { cellLife } from '@/lib/ecology';
import { FIGURE_OPTIONS } from '@/lib/portrait';

const person = (id: string, bornYear?: number): CharacterCard => ({ id, communityId: 'g1', entries: [{ section: 'Basics', field: 'Name', value: `Name ${id}`, points: null, citation: { cite: 'x', text: 'x', note: '' } as never, chapter: 1 }], ...(bornYear !== undefined ? { kin: { lineage: 'L', generation: 1, sex: 'f', bornYear } } : {}) });
function world(people: CharacterCard[]): AmnesiacState {
  return { ...emptyAmnesiac(), characters: people, world: { ticks: 120, communities: [{ id: 'g1', name: 'Marshend', siteId: 's1', residents: people.map(p => p.id), customs: [], visits: 0 }], infill: [{ id: 's1', x: 40, y: 40, name: 'Marshend', terrain: 'marsh', anchors: [], rule: '' }], buildings: [] } as never };
}

describe('upbringing', () => {
  const people = Array.from({ length: 8 }, (_, i) => person(`p${i}`));
  const s = world([...people, person('kid', 5)]);
  it('childhood incidents name only creatures and plants of the home ground', () => {
    const life = cellLife(40, 40, 'marsh');
    const names = [...life.animals, ...life.plants, ...life.trees].map(x => x.name);
    for (const p of people) for (const i of incidentsOf(s, p)) {
      expect(i.age).toBeGreaterThanOrEqual(4);
      expect(i.age).toBeLessThanOrEqual(13);
      expect(/\{\w+\}/.test(i.text + i.quirk)).toBe(false);
      if (/frog|newt|heron/.test(i.text)) expect(names.some(n => i.text.includes(n))).toBe(true);
    }
  });
  it('a meeting is remembered the same way by both people', () => {
    const a = meetingBetween(s, people[0]!, people[1]!), b = meetingBetween(s, people[1]!, people[0]!);
    expect(a?.count).toBe(b?.count);
    expect(a?.episodes.map(e => e.text)).toEqual(b?.episodes.map(e => e.text));
  });
  it('children have ambitions and dress as children; adults do not', () => {
    const kid = s.characters.find(c => c.id === 'kid')!;
    expect(ambitionOf(s, kid)).not.toBeNull();
    expect(FIGURE_OPTIONS.top[wornFigure(s, kid).top]!.name.startsWith('Tunic')).toBe(true);
    expect(ambitionOf(s, people[0]!)).toBeNull();
  });
});
