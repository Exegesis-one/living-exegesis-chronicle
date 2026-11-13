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
    expect(new Set(cellsAt(cells, 0.001).map(x => x.cell.part)).size).toBe(1); expect(cellsAt(cells, 1).length).toBe(cells.length);
  });
  it('ancestral parts form before the parts new to this lineage', () => {
    const born = (id: string) => Math.min(...cells.filter(x => x.part === id).map(x => x.born)), old = parts.find(p => p.kind === 'limb' && p.index === 0)!, fresh = parts.find(p => p.kind === 'limb' && p.index === 4)!;
    expect(old.origin).toBe('a'); expect(fresh.origin).toBe('c'); expect(born(old.id)).toBeLessThan(born(fresh.id));
  });
  it('is deterministic and the cells grow in size as they bud', () => {
    expect(JSON.stringify(growCells(bodyBubbles(c, parts), parts))).toBe(JSON.stringify(cells));
    const fresh = cells.find(x => !x.copied)!, early = cellsAt(cells, fresh.born + fresh.win / 2).find(x => x.cell.order === fresh.order)!; expect(early.r).toBeLessThan(fresh.r);
  });
  it('an inherited chunk is the same cells in the lineage that built it and in its descendant, copied whole; only new chunks grow cell by cell', () => {
    const pa = bodyParts(a, byId), ca = growCells(bodyBubbles(a, pa), pa, 600), cc = growCells(bodyBubbles(c, parts), parts, 600);
    const of = (cs: typeof ca, ps: typeof pa, key: string) => cs.filter(x => { const p = ps.find(q => q.id === x.part)!; return `${p.origin}/${p.kind}:${p.index}` === key; });
    const inA = of(ca, pa, 'a/limb:0'), inC = of(cc, parts, 'a/limb:0');
    expect(inA.length).toBeGreaterThan(0); const rs = (l: typeof inA) => l.map(x => x.r.toFixed(3)).sort(); expect(rs(inC)).toEqual(rs(inA));
    expect(inC.every(x => x.copied)).toBe(true);
    expect(cc.filter(x => !x.copied).every(x => parts.find(p => p.id === x.part)!.origin === 'c')).toBe(true);
    expect(Math.max(...cc.filter(x => x.copied).map(x => x.win))).toBeLessThan(Math.min(...cc.filter(x => !x.copied).map(x => x.win)));
  });
});
