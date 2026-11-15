import { describe, expect, it } from 'vitest';
import { beginWaterCycle, replayWaterCycle, stepWaterCycle, waterTotal } from '@/lib/terrain-water-cycle';
import { geometryOf } from '@/lib/polyhedral-substrate';
import { settlePolyhedral, type Terrain } from '@/lib/world-canvas';
import { planGeology, terrainAt } from '@/lib/geology';
import type { PlanetaryAffordanceVector } from '@/lib/planetary-affordance';

const pav = { energyFlux: 'steady-thermal', fluidMedium: 'aqueous-rapid', fluidDensity: 'shallow-marine', mineralPrecipitation: 'silica-heavy' } as PlanetaryAffordanceVector;
const coast: Terrain = { cx: 0, cy: 0, radius: 10, edges: [{ from: 1, to: 0, acc: 1 }], cells: [
  { id: 0, x: 0, y: 0, r: 2, elev: 0, sea: true, down: -1, acc: 2, sink: true, moist: 1, near: [1] },
  { id: 1, x: 5, y: 0, r: 2, elev: 1, down: 0, acc: 1, sink: false, moist: .2, near: [0] },
] };
describe('causal terrain water cycle', () => {
  it('evaporation removes surface water and transfers it to atmosphere', () => {
    const w = beginWaterCycle(coast), before = w.surface[0] ?? 0;
    stepWaterCycle(coast, w, pav);
    expect(w.evaporated[0]).toBeGreaterThan(0);
    expect(w.surface[0]).toBeLessThan(before);
    expect(w.vapor[0]).toBeGreaterThan(0);
  });
  it('wind transports ocean vapor uphill, condenses rain and fills soil', () => {
    const w = replayWaterCycle(coast, pav, 48);
    expect(w.rain[1]).toBeGreaterThan(0);
    expect(w.soil[1]).toBeGreaterThan(.25);
    expect(w.runoff[1]).toBeGreaterThan(0);
  });
  it('evaporation, precipitation, infiltration and runoff conserve total water', () => {
    const w = beginWaterCycle(coast), total = waterTotal(w);
    for (let i = 0; i < 100; i++) stepWaterCycle(coast, w, pav);
    expect(waterTotal(w)).toBeCloseTo(total, 10);
    expect([...w.surface, ...w.soil, ...w.vapor].every(v => v >= 0)).toBe(true);
  });
  it('no reservoir means no fabricated rain', () => {
    const w = beginWaterCycle(coast); w.surface.fill(0); w.soil.fill(0);
    for (let i = 0; i < 48; i++) stepWaterCycle(coast, w, pav);
    expect([...w.rain]).toEqual([0, 0]); expect(waterTotal(w)).toBe(0);
  });
  it('higher energy increases paid evaporation', () => {
    const a = beginWaterCycle(coast), b = beginWaterCycle(coast);
    stepWaterCycle(coast, a, { ...pav, energyFlux: 'low-geothermal' });
    stepWaterCycle(coast, b, { ...pav, energyFlux: 'chaotic-flaring' });
    expect(b.evaporated[0]).toBeGreaterThan(a.evaporated[0] ?? 0);
  });
  it('opening faces, identities and domains survive into mountains, sea and drainage', () => {
    const g = geometryOf(2256171197, pav), base = settlePolyhedral(g), plan = planGeology(base, pav, 2256171197);
    const terrain = terrainAt(base, plan, 1);
    expect(terrain.cells.length).toBe(g.cells.length);
    for (const c of terrain.cells) {
      const original = g.cells[c.id]; expect(c.domain).toBe(original?.kind); expect(c.poly?.length).toBe(original?.poly.length);
      const before = original?.poly[0], after = c.poly?.[0];
      if (before && after) expect(after.x - c.x).toBeCloseTo(before.x - (original?.c.x ?? 0), 8);
      if (c.down >= 0) expect(terrain.cells[c.down]?.elev).toBeLessThan(c.elev);
    }
    expect(terrain.cells.some(c => c.sea)).toBe(true);
    expect(terrain.cells.some(c => c.rock === 'orogen')).toBe(true);
    expect(terrain.cells.some(c => (c.rain ?? 0) > 0)).toBe(true);
    expect(terrain.cells.some(c => (c.evaporation ?? 0) > 0)).toBe(true);
  });
  it('same seed replays the same water and terrain without changing opening geometry', () => {
    const g = geometryOf(23, pav), base = settlePolyhedral(g), snapshot = JSON.stringify(g);
    const plan = planGeology(base, pav, 23);
    expect(terrainAt(base, plan, .5)).toEqual(terrainAt(base, plan, .5));
    expect(JSON.stringify(g)).toBe(snapshot);
  });
});