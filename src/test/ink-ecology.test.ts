import { describe, expect, it } from 'vitest';
import { enrichedMoisture, fertileCradle, growthSuitability, inkFrameAt, replayInkEcology, trophicChemistry } from '@/lib/ink-ecology';
import type { EcologicalNode } from '@/lib/descent-types';
import type { Terrain } from '@/lib/world-canvas';
import { planetaryAffordanceOf, type PlanetaryAffordanceVector as PAV } from '@/lib/planetary-affordance';
import { emptyAmnesiac } from '@/lib/amnesiac';

const pav: PAV = { ...planetaryAffordanceOf({ ...emptyAmnesiac(), worldSeed: 777 }, true), energyFlux: 'high-periodic', fluidMedium: 'aqueous-rapid', mineralPrecipitation: 'carbon-neutral', fluidDensity: 'shallow-marine', inheritanceChannel: 'molecular-nucleic', dissipationRate: 'rapid-weathering' };
const terrain: Terrain = { cx: 0, cy: 0, radius: 20, edges: [{ from: 0, to: 1, acc: 2 }], cells: [
  { id: 0, x: 0, y: 0, r: 5, elev: 0.5, down: 1, acc: 2, sink: false, moist: 0.55, near: [1] },
  { id: 1, x: 8, y: 0, r: 5, elev: 0.1, down: -1, acc: 4, sink: true, moist: 0.85, near: [0, 2], rock: 'rift' },
  { id: 2, x: 16, y: 0, r: 5, elev: 0.4, down: 1, acc: 1, sink: false, moist: 0.4, near: [1] },
] };
const maker: EcologicalNode = { id: 'maker', parents: [], generation: 0, extinctAt: 20, niche: 'harvester', traits: { harvest: 0.8, ingestion: 0.1, mobility: 0.1, branching: 0.6, cohesion: 0.6, sensing: 0.2, memory: 0.1, manipulation: 0.1, flexibility: 0.2, size: 0.5 }, fitness: 1, population: 2, parts: [] };
describe('causal ink ecology', () => {
  it('derives pigments from trophic substrate, not time or arbitrary seasonal colour', () => {
    expect(trophicChemistry(maker, pav)).toBe('light-harvest');
    expect(trophicChemistry(maker, { ...pav, fluidMedium: 'viscous-hydrocarbon' })).toBe('solvent-carbon');
    expect(trophicChemistry(maker, { ...pav, energyFlux: 'low-geothermal' })).toBe('thermal-mineral');
  });
  it('every loss leaves an exactly accounted sediment trace', () => {
    const replay = replayInkEcology(terrain, [maker], 777, pav);
    const paid = replay.traces.reduce((s, t) => s + t.mass, 0);
    const deposited = replay.frames.at(-1)?.sediment.reduce((a, b) => a + b, 0) ?? 0;
    expect(paid).toBeGreaterThan(0);
    expect(deposited).toBeCloseTo(paid, 10);
    expect(replay.traces.some(t => t.cause === 'extinction' && t.lineageId === maker.id)).toBe(true);
    expect(replay.frames.at(-1)?.patches).toEqual([]);
  });
  it('dark sediment increases moisture and suitability for subsequent colonisers', () => {
    const c = terrain.cells[0]; if (!c) throw new Error('missing cell');
    expect(enrichedMoisture(0.55, 1)).toBeCloseTo(0.66);
    expect(growthSuitability(c, 1, maker, pav)).toBeGreaterThan(growthSuitability(c, 0, maker, pav));
  });
  it('cold/dry cycles actually shed biomass without changing the lineage pigment', () => {
    const replay = replayInkEcology(terrain, [maker], 11, pav);
    expect(replay.traces.some(t => t.cause === 'weather' && t.mass > 0)).toBe(true);
    expect(new Set(replay.frames.flatMap(f => f.patches.map(p => p.chemistry)))).toEqual(new Set(['light-harvest']));
  });
  it('strong competitors displace cover while preserving the displaced biomass', () => {
    const rival = { ...maker, id: 'rival', generation: 3, extinctAt: 60, traits: { ...maker.traits, harvest: 1, cohesion: 1 } };
    const replay = replayInkEcology(terrain, [{ ...maker, extinctAt: 60 }, rival], 23, pav);
    expect(replay.traces.some(t => t.cause === 'competition' && t.mass > 0)).toBe(true);
    for (const f of replay.frames) for (const c of terrain.cells) expect(f.patches.filter(p => p.cell === c.id).reduce((s, p) => s + p.cover, 0)).toBeLessThanOrEqual(0.90000001);
  });
  it('replays byte-identically regardless of camera and retains sediment after all life dies', () => {
    const before = JSON.stringify([terrain, maker]);
    const replay = replayInkEcology(terrain, [maker], 23, pav);
    expect(replay).toEqual(replayInkEcology(terrain, [maker], 23, pav));
    expect(inkFrameAt(replay, 9999)?.sediment).toEqual(replay.frames.at(-1)?.sediment);
    expect(JSON.stringify([terrain, maker])).toBe(before);
    expect(fertileCradle(terrain)).toBe(1);
  });
  it('grazing pays biomass into soil and retains trackways after extinction', () => {
    const eater: EcologicalNode = { ...maker, id: 'eater', generation: 3, extinctAt: 12, niche: 'ingestor', traits: { ...maker.traits, ingestion: 0.8, mobility: 0.8 } };
    const replay = replayInkEcology(terrain, [maker, eater], 777, pav);
    expect(replay.traces.some(t => t.cause === 'grazing')).toBe(true);
    expect(replay.frames.at(-1)?.tracks.some(t => t.wear > 0)).toBe(true);
  });
});