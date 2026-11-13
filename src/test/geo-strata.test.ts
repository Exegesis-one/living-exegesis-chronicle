import { describe, expect, it } from 'vitest';
import { planGeology, terrainAt } from '@/lib/geology';
import { layStrata, surfaceAt } from '@/lib/geo-strata';
import type { Terrain, TerrainCell } from '@/lib/world-canvas';

const cells: TerrainCell[] = []; for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) cells.push({ id: j * 12 + i, x: i * 10, y: j * 10, r: 6, elev: 0.1 + ((i * 7 + j * 13) % 10) / 20, down: -1, acc: 1, sink: false, moist: 0, near: [] });
for (const a of cells) for (const b of cells) if (a.id < b.id && Math.hypot(a.x - b.x, a.y - b.y) < 12 * 1.4) { a.near.push(b.id); b.near.push(a.id); }
const base: Terrain = { cells, edges: [], cx: 55, cy: 55, radius: 80 };
const mk = (over: any = {}) => ({ energyFlux: 'high-periodic', fluidMedium: 'aqueous-rapid', fluidDensity: 'shallow-marine', mineralPrecipitation: 'carbon-neutral', dissipationRate: 'rapid-weathering', ...over }) as any;
const run = (pav: any) => { const plan = planGeology(base, pav, 5), t = terrainAt(base, plan, 1); return { t, s: layStrata(t, pav, 5, plan.vigor) }; };

describe('strata and gas', () => {
  it('is deterministic and every column rests on a basement', () => {
    const a = run(mk()), b = run(mk());
    expect(JSON.stringify(a.s)).toBe(JSON.stringify(b.s)); expect(a.s.columns.every(c => c[0]?.kind === 'basement')).toBe(true);
  });
  it('seas lay what the chemistry precipitates; volcanoes lay ash', () => {
    const { s, t } = run(mk({ mineralPrecipitation: 'silica-heavy' }));
    expect(s.columns.some(c => c.some(l => l.kind === 'silica'))).toBe(true); expect(s.columns.some((c, i) => t.cells[i]!.rock === 'volcano' && c.some(l => l.kind === 'ash'))).toBe(true);
  });
  it('what the high ground loses is laid down below it, none created', () => {
    const { s } = run(mk()); expect(s.eroded).toBeGreaterThan(0); expect(s.deposited).toBeLessThanOrEqual(s.eroded + 1e-9);
  });
  it('acid, fast-decay worlds weather faster; a dry world keeps its gas in the air', () => {
    const fast = run(mk({ mineralPrecipitation: 'silica-heavy' })).s.atmosphere, slow = run(mk({ mineralPrecipitation: 'ferrous-alkaline', dissipationRate: 'glass-static' })).s.atmosphere;
    expect(fast.weathering).toBeGreaterThan(slow.weathering);
    const dry = run(mk({ fluidMedium: 'vapor-sparse' })).s.atmosphere, wet = run(mk()).s.atmosphere;
    expect(dry.free).toBeGreaterThan(wet.free); expect(dry.greenhouse).toBeGreaterThan(wet.greenhouse);
  });
  it('layers appear in the order they were laid', () => {
    const { s } = run(mk()), early = s.columns.map((_, i) => surfaceAt(s, i, 0.1).height), late = s.columns.map((_, i) => surfaceAt(s, i, 1).height);
    expect(late.reduce((a, b) => a + b, 0)).toBeGreaterThan(early.reduce((a, b) => a + b, 0) * 0.9);
  });
});
