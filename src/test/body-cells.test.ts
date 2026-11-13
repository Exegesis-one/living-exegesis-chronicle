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

  describe('nested and duplicated chunks', () => {
    const gene = (id: string, family: any, w: number, origin: string) => ({ id, family, w, origin });
    const a2 = { ...a, genome: [gene('g:mobility:0', 'mobility', 0.3, 'ancestral'), gene('g:manipulation:0', 'manipulation', 0.1, 'ancestral')] } as any;
    const c2 = { ...c, traits: { ...c.traits, mobility: 0.34, manipulation: 0.67 }, genome: [gene('g:mobility:0', 'mobility', 0.45, 'ancestral'), gene('g:mobility:1', 'mobility', 0.3, 'dup:g:mobility:0'), gene('g:manipulation:0', 'manipulation', 0.1, 'ancestral'), gene('g:manipulation:1', 'manipulation', 0.1, 'new@9'), gene('g:manipulation:2', 'manipulation', 0.1, 'dup:g:manipulation:1')] } as any;
    const m = new Map([['a', a2], ['c', c2]]), pa = bodyParts(a2, m), pc = bodyParts(c2, m), seg = (ps: typeof pc, l: number, j: number) => ps.find(p => p.kind === 'segment' && p.parent?.endsWith(`limb:${l}`) && p.index === j)!;
    it('limbs are made of segment chunks; a duplicated gene is a repeated chunk that copies the first', () => {
      expect(pa.filter(p => p.kind === 'segment').length).toBe(pa.filter(p => p.kind === 'limb').length);
      expect(pc.filter(p => p.kind === 'segment').length).toBe(2 * pc.filter(p => p.kind === 'limb').length);
      expect(seg(pc, 0, 0).origin).toBe('a'); expect(seg(pc, 0, 1).origin).toBe('c');
      expect(seg(pc, 0, 1).copyOf).toBe(seg(pc, 0, 0).chunk); expect(seg(pc, 0, 1).chunk).toBe(seg(pc, 0, 0).chunk); expect(seg(pc, 0, 1).gene?.arose).toBe('dup:g:mobility:0');
    });
    it('a tuned gene gives the descendants a resized copy of the chunk', () => {
      expect(seg(pc, 0, 0).scale).toBeCloseTo(1.5, 5); expect(seg(pa, 0, 0).scale).toBe(1);
    });
    it('a duplicate is drawn as the same cells as its source, copied whole; a chunk new to the lineage grows cell by cell', () => {
      const cs = growCells(bodyBubbles(c2, pc), pc, 600), of = (id: string) => cs.filter(x => x.part === id);
      const s0 = of(seg(pc, 0, 0).id), s1 = of(seg(pc, 0, 1).id), rs = (l: typeof s0) => l.map(x => x.r.toFixed(2)).sort();
      expect(s1.length).toBeGreaterThan(0); expect(s1.every(x => x.copied)).toBe(true); expect(rs(s0).length).toBeGreaterThanOrEqual(rs(s1).length);
      const f = pc.filter(p => p.kind === 'finger'); expect(f.length).toBeGreaterThan(0);
      expect(f.find(p => p.gene?.arose === 'new@9')?.copyOf).toBeUndefined(); expect(f.some(p => p.copyOf)).toBe(true);
      expect(cs.filter(x => x.part === f.find(p => p.gene?.arose === 'new@9')!.id).every(x => !x.copied)).toBe(true);
    });
    it('every nested part sits in a part that exists and is drawn', () => {
      const ids = new Set(pc.map(p => p.id)); expect(pc.filter(p => p.parent).every(p => ids.has(p.parent!))).toBe(true);
      const drawn = new Set(bodyBubbles(c2, pc).map(b => b.part)); expect(pc.every(p => drawn.has(p.id))).toBe(true);
    });
  });
});
