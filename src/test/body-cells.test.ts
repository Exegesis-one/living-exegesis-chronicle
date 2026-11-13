import { describe, expect, it } from 'vitest';
import { bodyBubbles, bodyParts } from '@/lib/body-parts';
import { cellsAt, growCells } from '@/lib/body-cells';
import type { EcologicalNode, OrganismTraits } from '@/lib/descent-types';

const T = (o: Partial<OrganismTraits> = {}): OrganismTraits => ({ harvest: 0, ingestion: 0, mobility: 0, branching: 0, cohesion: 0, sensing: 0, memory: 0, manipulation: 0, flexibility: 0.3, size: 0.4, ...o });
const node = (id: string, parents: string[], generation: number, traits: OrganismTraits, niche: EcologicalNode['niche'] = 'ingestor'): EcologicalNode => ({ id, parents, generation, niche, traits, fitness: 1, population: 10, parts: ['envelope'] } as any);
const a = node('a', ['cell'], 1, T({ mobility: 0.34, sensing: 0.34, ingestion: 0.5, size: 0.8 })), c = node('c', ['a'], 9, T({ mobility: 0.84, sensing: 0.67, manipulation: 0.67, memory: 0.4, ingestion: 0.5, size: 0.8 }));
const byId = new Map([a, c].map(n => [n.id, n])), parts = bodyParts(c, byId), cells = growCells(bodyBubbles(c, parts), parts);

describe('bodies grown from cells', () => {
  it('a body is many small cells, each belonging to a part in the ledger, within budget', () => {
    expect(cells.length).toBeGreaterThan(40); expect(cells.length).toBeLessThan(220);
    const ids = new Set(parts.map(p => p.id)); expect(cells.every(x => ids.has(x.part))).toBe(true);
    for (const p of parts) expect(cells.some(x => x.part === p.id)).toBe(true);
  });
  it('every cell buds from a cell that is already there, and starts from one', () => {
    expect(cells[0]!.born).toBe(0);
    for (const x of cells) if (x.order > 0) expect(cells.some(y => y.order < x.order && y.x === x.px && y.y === x.py)).toBe(true);
    expect(cellsAt(cells, 0.001).length).toBeLessThan(5); expect(cellsAt(cells, 1).length).toBe(cells.length);
  });
  it('ancestral parts form before the parts new to this lineage', () => {
    const born = (id: string) => Math.min(...cells.filter(x => x.part === id).map(x => x.born)), old = parts.find(p => p.kind === 'limb' && p.index === 0)!, fresh = parts.find(p => p.kind === 'limb' && p.index === 4)!;
    expect(old.origin).toBe('a'); expect(fresh.origin).toBe('c'); expect(born(old.id)).toBeLessThan(born(fresh.id));
  });
  it('is deterministic and the cells grow in size as they bud', () => {
    expect(JSON.stringify(growCells(bodyBubbles(c, parts), parts))).toBe(JSON.stringify(cells));
    const early = cellsAt(cells, cells[5]!.born + 0.03).find(x => x.cell.order === 5)!; expect(early.r).toBeLessThan(cells[5]!.r);
  });
});
