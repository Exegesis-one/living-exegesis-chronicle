import { describe, expect, it } from 'vitest';
import { PROLOGUE_SECONDS, startFlow, stepFlow } from '@/lib/primordial-flow';
import { aliveAt, canvasState, placeLineages, settleTerrain } from '@/lib/world-canvas';
import { buildEvolutionaryWorld } from '@/lib/evolutionary-world';
import { emptyAmnesiac } from '@/lib/amnesiac';

const settled = (seed: number) => { const f = startFlow(seed); while (f.time < PROLOGUE_SECONDS) stepFlow(f, 0.025); return f; };

describe('unbroken genesis canvas', () => {
  const flow = settled(11), terrain = settleTerrain(flow);
  it('turns the same divided cells into ground whose water runs downhill to sinks', () => {
    expect(terrain.cells.length).toBe(flow.blobs.length - 1);
    for (const c of terrain.cells) if (c.down >= 0) expect(terrain.cells[c.down]!.elev).toBeLessThan(c.elev);
    expect(terrain.cells.some(c => c.sink)).toBe(true);
    const total = terrain.cells.filter(c => c.sink).reduce((a, c) => a + c.acc, 0);
    expect(total).toBe(terrain.cells.length);
  });
  it('is the same land for the same world', () => {
    expect(settleTerrain(settled(11)).cells.map(c => c.elev)).toEqual(terrain.cells.map(c => c.elev));
  });
  it('places each daughter lineage on or beside its parent lineage', () => {
    const d = buildEvolutionaryWorld({ ...emptyAmnesiac(), worldSeed: 11 }, true);
    const nodes = d.radiation.nodes.filter(n => n.niche !== 'virus'), placed = placeLineages(terrain, nodes, 11);
    for (const n of nodes) {
      const me = placed.get(n.id)!, parent = placed.get(n.parents[0] ?? '');
      if (parent) expect([parent.cell, ...terrain.cells[parent.cell]!.near]).toContain(me.cell);
    }
    expect(nodes.filter(n => aliveAt(n, 160)).length).toBeGreaterThan(0);
  });
  it('maps the frame list onto one continuous land → life → people progression', () => {
    const frames = [{ id: 'physical:0', epoch: 'Physical descent' }, { id: 'cell:1', epoch: 'Common ancestry' }, { id: 'ecology:0', epoch: 'Ecological radiation' }, { id: 'ecology:5', epoch: 'Ecological radiation' }, { id: 'contact:1', epoch: 'Living accounts' }];
    expect(canvasState(frames, 0).stage).toBe('land');
    expect(canvasState(frames, 1).land).toBe(1);
    expect(canvasState(frames, 3)).toMatchObject({ stage: 'life', generation: 5 });
    expect(canvasState(frames, 4).stage).toBe('people');
  });
});
