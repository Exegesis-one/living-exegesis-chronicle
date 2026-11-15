import { describe, expect, it } from 'vitest';
import { packedWorldOf, queryCellCuesForBiology, nearestCell, unpackDomain } from '@/lib/polyhedral-tessellation';
import { geometryOf } from '@/lib/polyhedral-substrate';
import { planetaryAffordanceOf } from '@/lib/planetary-affordance';

describe('packed tessellation', () => {
  const pav = planetaryAffordanceOf(23 as never);
  it('is cached, 20 bytes per cell, and matches the opening geometry', () => {
    const w = packedWorldOf(23, pav), g = geometryOf(23, pav, 90);
    expect(packedWorldOf(23, pav)).toBe(w);
    expect(w.count).toBe(g.cells.length);
    expect(w.positions.byteLength + w.elevation.byteLength + w.sphericity.byteLength + w.chiralTwist.byteLength + w.downstreamIdx.byteLength + w.archetypeId.byteLength + w.packedFlags.byteLength).toBe(w.count * 20);
  });
  it('finds the true nearest cell and reports its domain', () => {
    const w = packedWorldOf(23, pav), g = geometryOf(23, pav, 90);
    for (const c of g.cells.slice(0, 40)) {
      expect(nearestCell(w, c.c.x, c.c.y)).toBe(c.id);
      const cue = queryCellCuesForBiology(w, c.c.x, c.c.y);
      expect(cue.domain).toBe(unpackDomain(w.packedFlags[c.id]!));
      expect(cue.murrayExponent).toBeGreaterThan(1);
      if (c.kind !== 'bio') expect(cue.chiralTwist).toBe(0);
    }
  });
});
