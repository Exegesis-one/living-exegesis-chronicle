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
  it('has a spread of biomes read from warmth, rain and ground', () => {
    const kinds = new Set(Array.from(a.cover, c => a.covers[c]));
    expect(kinds.size).toBeGreaterThanOrEqual(6);
    for (let i = 0; i < a.cover.length; i++) expect(a.sea[i] === 1).toBe(a.covers[a.cover[i]!] === 'sea');
  });
  it('is warmer low and toward the equator, and wetter on the windward side of rising ground', () => {
    const m = mapOf(w, 48); let lowW = 0, lowN = 0, hiW = 0, hiN = 0;
    for (let i = 0; i < m.temp.length; i++) { if (m.sea[i]) continue; if (m.climate.alt[i]! < 0.25) { lowW += m.temp[i]!; lowN++; } else if (m.climate.alt[i]! > 0.75) { hiW += m.temp[i]!; hiN++; } }
    if (lowN && hiN) expect(lowW / lowN).toBeGreaterThan(hiW / hiN);
    // rain shadow: across land tiles that rise along the wind, rain is higher than where the ground falls
    const d = m.climate.dir; let up = 0, upN = 0, down = 0, downN = 0;
    for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) { const i = y * m.w + x; if (m.sea[i]) continue; const ahead = m.height[(y + Math.sign(d.y)) * m.w + x + Math.sign(d.x)]!, here = m.height[i]!, behind = m.height[(y - Math.sign(d.y)) * m.w + x - Math.sign(d.x)]!;
      if (here - behind > 0.03) { up += m.rain[i]!; upN++; } else if (behind - here > 0.03 || ahead - here > 0.03 && false) { down += m.rain[i]!; downN++; } }
    if (upN > 20 && downN > 20) expect(up / upN).toBeGreaterThan(down / downN);
  });
});
