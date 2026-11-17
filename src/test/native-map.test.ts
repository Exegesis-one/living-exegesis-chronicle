import { describe, expect, it } from 'bun:test';
import { buildEvolutionaryWorld } from '../lib/evolutionary-world';
import { emptyAmnesiac } from '../lib/amnesiac';
import { foundNativeCivilization } from '../lib/native-civilization';
import { mapSnapshot, mapOf } from '../lib/native-map';

const world = (seed: number) => foundNativeCivilization(buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: seed }, true));
describe('native map', () => {
  const w = world(23), a = mapSnapshot(w, 48), b = mapSnapshot(world(23), 48);
  it('is deterministic', () => expect(JSON.stringify(a)).toBe(JSON.stringify(b)));
  it('has sea and land, and rivers on land only', () => {
    expect(a.sea.some(v => v === 1)).toBe(true); expect(a.sea.some(v => v === 0)).toBe(true);
    for (let i = 0; i < a.river.length; i++) if (a.river[i]) expect(a.sea[i]).toBe(0);
  });
  it('stands every site on dry ground, and people near their site', () => {
    for (const s of a.sites) expect(a.sea[s.ty * a.w + s.tx]).toBe(0);
    expect(a.sites.length).toBe(w.sites.length);
    for (const p of a.people) { const s = a.sites.find(x => x.id === p.site)!; expect(Math.hypot(p.tx - s.tx, p.ty - s.ty)).toBeLessThan(8); }
  });
  it('lets every land tile drain: rivers collect at least what falls on them', () => {
    const m = mapOf(w, 48); for (let i = 0; i < m.acc.length; i++) expect(m.acc[i]).toBeGreaterThanOrEqual(1);
  });
});
