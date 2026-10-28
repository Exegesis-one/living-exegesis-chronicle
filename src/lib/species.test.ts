import { describe as d, expect, it } from 'vitest';
import { naturalHistory, distance } from './species';
import { streams, elevation, weatherAt } from './hydrology';
const sites = [
  { name: 'High Crag', x: 10, y: 10, terrain: 'mountain' }, { name: 'Long Mead', x: 40, y: 30, terrain: 'plain' },
  { name: 'Grey Strand', x: 70, y: 60, terrain: 'coast' }, { name: 'Alder Fen', x: 30, y: 60, terrain: 'marsh' },
  { name: 'Oak Hanger', x: 60, y: 20, terrain: 'forest' },
];
d('natural history', () => {
  it('water runs downhill from springs', () => {
    const s = streams(sites, 3);
    expect(s.length).toBeGreaterThan(0);
    const line = s[0]!;
    expect(elevation(line.at(-1)!, sites, 3)).toBeLessThan(elevation(line[0]!, sites, 3));
  });
  it('is deterministic and evolves new species over time', () => {
    const a = naturalHistory(sites, 60 * 200, 7, [1]), b = naturalHistory(sites.map(x => ({ ...x })), 60 * 200, 7, [1]);
    expect(a.lineages.map(l => l.name)).toEqual(b.lineages.map(l => l.name));
    const founders = naturalHistory(sites, 0, 7).lineages;
    expect(a.lineages.some(l => l.generation > 0)).toBe(true);
    expect(founders.some(l => l.generation === 0)).toBe(true);
    expect(founders.some(l => l.generation > 0 && l.extinct === undefined)).toBe(true);
    const child = a.lineages.find(l => l.parents.length);
    expect(child).toBeTruthy();
  });
  it('distance is zero for identical forms', () => {
    const l = naturalHistory(sites, 0, 1).lineages[0]!;
    expect(distance(l, l)).toBe(0);
  });
  it('weather follows seasons', () => { expect(weatherAt(0, 1).season).toBe('spring'); expect(weatherAt(240 * 3, 1).season).toBe('winter'); });
});
