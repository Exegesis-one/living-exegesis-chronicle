import type { EcologicalNode, Gene } from './descent-types';
import { hash } from './library';
import { lineageColor } from './world-palette';

/**
 * Every body part of every lineage, accounted for in its descent. A part is named by its kind and place (`limb:2`) and exists in a
 * lineage when that lineage's traits give at least that many of the kind. Its origin is the oldest ancestor in the unbroken line of
 * parents that already had it (the innovation); if the line is unbroken to the founding lineage, the founder is the origin and the part
 * is `ancestral`. A part is a CHUNK: built once where it arose (a mutation) and copied whole by every descendant that inherited the ability, so
 * its cells are the same in all of them (body-cells.ts); a chunk exists only where a mutation made it. The gene that carries it is read at that lineage, with how it arose. A part with no
 * ancestor that had it is new in this lineage. Each part is drawn as bubbles (bodyBubbles); nothing is drawn that is not in the ledger.
 * Engine posits (stated): the trait-to-count rules below, the same as the lineage drawings used.
 */
export type PartKind = 'stalk' | 'branch' | 'leaf' | 'crown' | 'root' | 'module' | 'trunk' | 'head' | 'limb' | 'eye' | 'arm' | 'mouth' | 'filament' | 'spore' | 'envelope' | 'nucleus' | 'bead';
export interface Part { id: string; kind: PartKind; index: number; origin: string; originGeneration: number; ancestral: boolean; inherited: boolean; gene?: { id: string; arose: string } }
/** The chunk a part is an instance of: the same in the lineage that first built it and in every descendant that inherited it. */
export const chunkKey = (p: Part) => `${p.origin}/${p.kind}:${p.index}`;

const FAMILY: Record<PartKind, keyof EcologicalNode['traits']> = { stalk: 'size', branch: 'branching', leaf: 'harvest', crown: 'harvest', root: 'cohesion', module: 'harvest', trunk: 'cohesion', head: 'memory', limb: 'mobility', eye: 'sensing', arm: 'manipulation', mouth: 'ingestion', filament: 'size', spore: 'size', envelope: 'flexibility', nucleus: 'cohesion', bead: 'memory' };
export const countOf = (n: EcologicalNode, kind: PartKind): number => {
  const t = n.traits, genes = n.genome?.length ?? Math.round(8 + t.size * 6), captured = n.genome?.filter(g => g.origin.startsWith('capture')).length ?? 0;
  switch (n.niche) {
    case 'harvester': return ({ stalk: 1, branch: 1 + Math.round(t.branching * 4), leaf: 1 + Math.round(t.branching * 4), crown: 1, root: 1, module: captured } as Partial<Record<PartKind, number>>)[kind] ?? 0;
    case 'ingestor': return ({ trunk: 1 + Math.round(t.cohesion * 2), head: t.sensing > 0.15 || t.memory > 0.25 ? 1 : 0, limb: Math.round(t.mobility * 6), eye: Math.round(t.sensing * 3), arm: Math.round(t.manipulation * 3), mouth: t.ingestion > 0.3 ? 1 : 0 } as Partial<Record<PartKind, number>>)[kind] ?? 0;
    case 'recycler': return ({ filament: 5 + Math.round(t.size * 6), spore: 3 + Math.round(genes / 8) } as Partial<Record<PartKind, number>>)[kind] ?? 0;
    default: return ({ envelope: 1, nucleus: n.parts.includes('compartment') ? 1 : 0, bead: Math.min(14, genes) } as Partial<Record<PartKind, number>>)[kind] ?? 0;
  }
};
const KINDS: PartKind[] = ['stalk', 'branch', 'leaf', 'crown', 'root', 'module', 'trunk', 'head', 'limb', 'eye', 'arm', 'mouth', 'filament', 'spore', 'envelope', 'nucleus', 'bead'];

export function bodyParts(n: EcologicalNode, byId: ReadonlyMap<string, EcologicalNode>): Part[] {
  const parts: Part[] = [];
  for (const kind of KINDS) for (let i = 0; i < countOf(n, kind); i++) {
    let at = n, ancestral = false;
    for (;;) { const p = at.parents.map(id => byId.get(id)).find((q): q is EcologicalNode => !!q && countOf(q, kind) > i); if (!p) { ancestral = !at.parents.some(id => byId.has(id)); break; } at = p; }
    // The gene is read at the lineage where the chunk arose: that is the mutation (new, duplicated, transferred or captured) that made it.
    const fam = (at.genome ?? []).filter((g: Gene) => g.family === FAMILY[kind]), g = fam.length ? fam[(i + hash(`${at.id}:${kind}`)) % fam.length] : undefined;
    parts.push({ id: `${n.id}/${kind}:${i}`, kind, index: i, origin: at.id, originGeneration: at.generation, ancestral, inherited: at.id !== n.id, ...(g ? { gene: { id: g.id, arose: g.origin } } : {}) });
  }
  return parts;
}

export interface BodyBubble { x: number; y: number; r: number; part: string; kind: PartKind; fill: string; stroke: string; inner?: boolean }
const wob = (h: number, k: number) => (((h >>> (k % 24)) & 15) - 7.5) / 7.5;
const chain = (out: BodyBubble[], part: Part, col: { fill: string; stroke: string }, x0: number, y0: number, dx: number, dy: number, n: number, r0: number, shrink = 0.8) => { let r = r0; for (let k = 0; k < n; k++) { out.push({ x: x0 + dx * k, y: y0 + dy * k, r, part: part.id, kind: part.kind, fill: col.fill, stroke: col.stroke }); r *= shrink; } };

/** The body as bubbles on a -50..50 square, one group of bubbles per part in the ledger. `upright` stands an eater up on two legs (a sapient body). */
export function bodyBubbles(n: EcologicalNode, parts: Part[], upright = false): BodyBubble[] {
  const t = n.traits, col = lineageColor(n), h = hash(`art:${n.id}`), out: BodyBubble[] = [], of = (k: PartKind) => parts.filter(p => p.kind === k);
  if (n.niche === 'harvester') {
    const stalkH = 22 + t.size * 24, leaf = 4 + t.harvest * 7, br = of('branch'), lf = of('leaf');
    for (const p of of('stalk')) chain(out, p, col, 0, 46, 0, -stalkH / 6, 7, 3.2, 0.95);
    br.forEach((p, k) => { const y = 46 - stalkH * (0.25 + 0.7 * (k + 1) / (br.length + 1)), side = k % 2 ? 1 : -1; chain(out, p, col, side * 3, y, side * 4, -1.5, 3, 2.2, 0.85); const l = lf[k]; if (l) out.push({ x: side * 15, y: y - 5, r: leaf * (0.8 + 0.4 * ((k + 2) % 3) / 2), part: l.id, kind: 'leaf', fill: col.fill, stroke: col.stroke }); });
    for (const p of of('crown')) out.push({ x: 0, y: 46 - stalkH - 3, r: leaf * 0.9, part: p.id, kind: 'crown', fill: col.fill, stroke: col.stroke });
    for (const p of of('root')) chain(out, p, col, -6, 49, 6, 0.5, 3, 2.4, 0.9);
    for (const p of of('module')) out.push({ x: (p.index % 2 ? 1 : -1) * 8, y: 46 - stalkH * 0.5 - p.index * 3, r: 1.7, part: p.id, kind: 'module', fill: col.stroke, stroke: col.stroke, inner: true });
  } else if (n.niche === 'ingestor') {
    const bw = 8 + t.size * 7 + t.cohesion * 3, segs = of('trunk');
    if (upright) {
      segs.forEach((p, k) => out.push({ x: 0, y: 8 - k * (bw * 0.9), r: bw * 0.62, part: p.id, kind: 'trunk', fill: col.fill, stroke: col.stroke }));
      const topY = 8 - (segs.length - 1) * bw * 0.9 - bw * 0.7;
      for (const p of of('head')) out.push({ x: 0, y: topY - 6, r: 7 + t.memory * 6, part: p.id, kind: 'head', fill: col.fill, stroke: col.stroke });
      of('limb').slice(0, 2).forEach((p, k) => chain(out, p, col, (k ? 1 : -1) * 4, 14, (k ? 1 : -1) * 1.2, 7, 4, 4.4, 0.88));
      of('arm').slice(0, 2).forEach((p, k) => chain(out, p, col, (k ? 1 : -1) * (bw * 0.7), topY + 14, (k ? 1 : -1) * 5, 5, 3, 3.2, 0.85));
      of('eye').forEach((p, k) => out.push({ x: (k - (of('eye').length - 1) / 2) * 5, y: topY - 8, r: 1.9, part: p.id, kind: 'eye', fill: '#fff', stroke: col.stroke, inner: true }));
      for (const p of of('mouth')) out.push({ x: 0, y: topY - 1.5, r: 1.6, part: p.id, kind: 'mouth', fill: col.stroke, stroke: col.stroke, inner: true });
    } else {
      segs.forEach((p, k) => out.push({ x: -bw + (k + 0.5) * (2 * bw / segs.length), y: 0, r: bw / Math.max(1, segs.length) + 4, part: p.id, kind: 'trunk', fill: col.fill, stroke: col.stroke }));
      const legs = of('limb'); legs.forEach((p, k) => chain(out, p, col, -bw * 0.7 + (1.4 * bw * k) / Math.max(1, legs.length - 1), 7, wob(h, k) * 1.2, 4, 3, 2.4, 0.85));
      of('arm').forEach((p, k) => chain(out, p, col, bw * 0.7, -2 + k * 4, 4, -1.5 + k, 3, 2.2, 0.85));
      for (const p of of('head')) out.push({ x: -bw - 2, y: -3, r: 5 + t.memory * 4, part: p.id, kind: 'head', fill: col.fill, stroke: col.stroke });
      of('eye').forEach((p, k) => out.push({ x: -bw - 4 + k * 3, y: -6, r: 1.6, part: p.id, kind: 'eye', fill: '#fff', stroke: col.stroke, inner: true }));
      for (const p of of('mouth')) chain(out, p, col, -bw - 7, 0, -2.5, 0, 2, 1.7, 0.9);
    }
  } else if (n.niche === 'recycler') {
    of('filament').forEach((p, k, all) => { const a = (k / all.length) * Math.PI * 2 + wob(h, k) * 0.3, len = 12 + t.size * 12; chain(out, p, col, Math.cos(a) * 4, 6 + Math.sin(a) * 2.5, Math.cos(a) * len / 3, Math.sin(a) * len / 6, 3, 2.6, 0.85); });
    of('spore').forEach((p, k) => { const x = -14 + k * 7 + wob(h, k); chain(out, p, col, x, 6, 0, -3, 2, 1.8, 1.3); });
  } else {
    for (const p of of('envelope')) out.push({ x: 0, y: 0, r: 18 + t.flexibility * 6, part: p.id, kind: 'envelope', fill: col.fill, stroke: col.stroke });
    for (const p of of('nucleus')) out.push({ x: wob(h, 2) * 5, y: wob(h, 5) * 5, r: 5, part: p.id, kind: 'nucleus', fill: col.fill, stroke: col.stroke, inner: true });
    const beads = of('bead'); beads.forEach((p, k) => { const a = (k / beads.length) * Math.PI * 2; out.push({ x: Math.cos(a) * 11, y: Math.sin(a) * 11, r: 1.5, part: p.id, kind: 'bead', fill: col.stroke, stroke: col.stroke, inner: true }); });
  }
  return out;
}
