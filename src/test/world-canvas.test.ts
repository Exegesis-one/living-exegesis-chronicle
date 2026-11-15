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

import { foundSiteCells as _foundSiteCells } from '@/lib/world-canvas';
describe('settlement founding on contrasting ground', () => {
  const cell = (id: number, near: number[], sat: number, sea = false) => ({ id, x: 0, y: 0, r: 1, elev: 0, down: -1, acc: 1, sink: false, moist: sat, near, sea, substrate: { hardness: 0.2, porosity: 0.7, saturation: sat } });
  const t = { cells: [cell(0, [1, 2], 1, true), cell(1, [0, 2], 1, true), cell(2, [0, 1], 0.27)], edges: [], cx: 0, cy: 0, radius: 1 };
  it('keeps the cradle, never shares a cell, prefers dry contrasting ground', () => {
    const out = _foundSiteCells(t, [0, 1, 1]);
    expect(out[0]).toBe(0);
    expect(out[1]).toBe(2);
    expect(new Set(out).size).toBe(3);
  });
});

import { canvasState as cs } from '@/lib/world-canvas';
import { it as it2, expect as ex2 } from 'vitest';
it2('a belief beat never sends the scene back to an earlier stage', () => {
  const frames = [{ id: 'a', epoch: 'Physical descent' }, { id: 'e:1', epoch: 'Ecological radiation' }, { id: 'b', epoch: 'History of interpretation' }, { id: 'c', epoch: 'Physical descent' }];
  ex2(cs(frames, 2).stage).toBe('people');
  ex2(cs(frames, 3).stage).toBe('people');
});
