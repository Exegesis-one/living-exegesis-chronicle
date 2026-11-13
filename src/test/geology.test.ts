import { describe, expect, it } from 'vitest';
import { planGeology, terrainAt } from '@/lib/geology';
import type { Terrain, TerrainCell } from '@/lib/world-canvas';

const cells: TerrainCell[] = []; for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) cells.push({ id: j * 12 + i, x: i * 10, y: j * 10, r: 6, elev: 0.1 + ((i * 7 + j * 13) % 10) / 20, down: -1, acc: 1, sink: false, moist: 0, near: [] });
for (const a of cells) for (const b of cells) if (a.id < b.id && Math.hypot(a.x - b.x, a.y - b.y) < 12 * 1.4) { a.near.push(b.id); b.near.push(a.id); }
const base: Terrain = { cells, edges: [], cx: 55, cy: 55, radius: 80 };
const pav = (energyFlux: any, fluidMedium: any = 'aqueous-rapid') => ({ energyFlux, fluidMedium, fluidDensity: 'shallow-marine' }) as any;

describe('geology', () => {
  it('begins as the one landmass, and the same seed gives the same history', () => {
    const plan = planGeology(base, pav('high-periodic'), 7), t0 = terrainAt(base, plan, 0);
    expect(t0.cells.every(c => c.x === c.ox && c.y === c.oy)).toBe(true);
    expect(JSON.stringify(terrainAt(base, planGeology(base, pav('high-periodic'), 7), 1))).toBe(JSON.stringify(terrainAt(base, plan, 1)));
  });
  it('a strong driver breaks the crust into drifting plates with ranges and rifts', () => {
    const plan = planGeology(base, pav('high-periodic'), 7), t1 = terrainAt(base, plan, 1);
    expect(plan.regime).toBe('plates'); expect(new Set(plan.plate).size).toBeGreaterThanOrEqual(3);
    expect(t1.cells.some(c => Math.hypot(c.x - c.ox!, c.y - c.oy!) > 5)).toBe(true);
    expect(t1.cells.some(c => c.rock === 'orogen')).toBe(true); expect(t1.cells.some(c => c.rock === 'rift')).toBe(true);
  });
  it('a weak driver leaves a stagnant lid: no drift, plumes and volcanoes', () => {
    const plan = planGeology(base, pav('low-geothermal'), 7), t1 = terrainAt(base, plan, 1);
    expect(plan.regime).toBe('stagnant-lid'); expect(t1.cells.every(c => c.x === c.ox && c.y === c.oy)).toBe(true); expect(t1.cells.some(c => c.rock === 'volcano')).toBe(true);
  });
  it('the solvent sets the sea and the rivers', () => {
    const wet = terrainAt(base, planGeology(base, pav('steady-thermal', 'aqueous-rapid'), 3), 1), dry = terrainAt(base, planGeology(base, pav('steady-thermal', 'vapor-sparse'), 3), 1);
    expect(wet.cells.filter(c => c.sea).length).toBeGreaterThan(dry.cells.filter(c => c.sea).length);
    expect(wet.edges.length).toBeGreaterThan(dry.edges.length);
  });
});
