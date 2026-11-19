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
export type PartKind = 'graft' | 'segment' | 'finger' | 'twig' | 'lobe' | 'stalk' | 'branch' | 'leaf' | 'crown' | 'root' | 'module' | 'trunk' | 'head' | 'limb' | 'eye' | 'arm' | 'mouth' | 'filament' | 'spore' | 'envelope' | 'nucleus' | 'bead' | 'ornament' | 'store' | 'lure' | 'cloud' | 'bud';
export interface Part {
  id: string; kind: PartKind; index: number; origin: string; originGeneration: number; ancestral: boolean; inherited: boolean; gene?: { id: string; arose: string };
  /** The part this chunk is nested in (a segment's limb), and which of that part's sub-chunks it is. */
  parent?: string;
  /** Set when a duplication mutation made this chunk: the chunk it copies (its cells are that chunk's cells). */
  copyOf?: string;
  /** How much this lineage has tuned the chunk since it arose (its gene's weight now over then), 1 when untouched. */
  scale: number;
  /** The chunk this part is an instance of. */
  chunk: string;
  /** For a graft (a chunk attached to any other chunk by a gene beyond a family's canonical slots): the chunk it sits on, chosen where the gene arose. */
  host?: string;
  /** How deep in other chunks it sits. */
  depth?: number;
}
/** The chunk a part is an instance of: the same in the lineage that first built it and in every descendant that inherited it, and for a duplicate the same as the chunk it copies. */
export const chunkKey = (p: Part) => p.chunk;
/** For a graft: the chunk it is attached to, fixed where its gene arose. */
export const hostChunkOf = (p: Part) => p.host;

const FAMILY: Record<PartKind, keyof EcologicalNode['traits']> = { ornament: 'sensing', store: 'cohesion', lure: 'branching', cloud: 'harvest', bud: 'branching', graft: 'size', segment: 'mobility', finger: 'manipulation', twig: 'branching', lobe: 'harvest', stalk: 'size', branch: 'branching', leaf: 'harvest', crown: 'harvest', root: 'cohesion', module: 'harvest', trunk: 'cohesion', head: 'memory', limb: 'mobility', eye: 'sensing', arm: 'manipulation', mouth: 'ingestion', filament: 'size', spore: 'size', envelope: 'flexibility', nucleus: 'cohesion', bead: 'memory' };
/** Parts of reproduction, read from the lineage's evolved loci through its mating reading (mating-strategy.ts): a signal organ where it courts or broods with a mate, a lure where a carrier carries its gametes, a store where the young are provisioned, a cloud of gametes cast into the medium, buds where it copies itself. None on old saves (no `repro`) or on a virus. */
export const REPRO_KINDS: readonly PartKind[] = ['ornament', 'store', 'lure', 'cloud', 'bud'];
const reproCount = (n: EcologicalNode, kind: PartKind): number => {
  const m = n.mating; if (!n.repro || !m || n.niche === 'virus') return 0;
  switch (kind) {
    case 'ornament': return (m.mode === 'courtship' || m.mode === 'brood') && m.display > 0.1 ? 1 + Math.round(m.display * 4) : 0;
    case 'lure': return m.mode === 'vector' ? 1 + Math.round(m.display * 2) : 0;
    case 'store': return m.investment > 0.3 ? 1 + Math.round((m.investment - 0.3) * 3) : 0;
    case 'cloud': return m.mode === 'broadcast' ? 1 + Math.round(m.fecundity * 3) : 0;
    case 'bud': return m.mode === 'budding' ? 1 + Math.round(m.fecundity * 2) : 0;
    default: return 0;
  }
};
// A lineage's counts never change once the descent has run and are asked for again for every ancestor of every body, so each is remembered.
const countMemo = new WeakMap<EcologicalNode, Map<PartKind, number>>();
export const countOf = (n: EcologicalNode, kind: PartKind): number => {
  const m = countMemo.get(n) ?? countMemo.set(n, new Map()).get(n)!, hit = m.get(kind);
  if (hit !== undefined) return hit; const v = countUncached(n, kind); m.set(kind, v); return v;
};
const countUncached = (n: EcologicalNode, kind: PartKind): number => {
  if (kind === 'graft' || NESTS.some(x => x.sub === kind)) return 0;
  if (REPRO_KINDS.includes(kind)) return reproCount(n, kind);
  const t = n.traits, genes = n.genome?.length ?? Math.round(8 + t.size * 6), captured = n.genome?.filter(g => g.origin.startsWith('capture')).length ?? 0;
  switch (n.niche) {
    case 'harvester': return ({ stalk: 1, branch: 1 + Math.round(t.branching * 4), leaf: 1 + Math.round(t.branching * 4), crown: 1, root: 1, module: captured } as Partial<Record<PartKind, number>>)[kind] ?? 0;
    case 'ingestor': if (n.genome) { // a lineage with a recorded genome has the number of each organ its own history gave it: the genes of the family it carries (every sapient lineage saturates the traits, so counting from traits made every body the same)
      const fg = (f: keyof EcologicalNode['traits']) => famGenes(n, f).length, lg = (x: number) => Math.log2(Math.max(1, x));
      const by: Partial<Record<PartKind, number>> = { trunk: Math.max(1, Math.min(4, 1 + Math.round(lg(fg('cohesion')) / 2))), head: t.sensing > 0.15 || t.memory > 0.25 ? 1 : 0, limb: t.mobility < 0.15 ? 0 : Math.max(2, Math.min(8, fg('mobility'))), eye: t.sensing < 0.15 ? 0 : Math.max(1, Math.min(6, Math.round(1 + lg(fg('sensing'))))), arm: t.manipulation < 0.15 ? 0 : Math.max(1, Math.min(6, fg('manipulation'))), mouth: t.ingestion > 0.3 ? 1 : 0 };
      if (by[kind] !== undefined) return by[kind]!; }
      return ({ trunk: 1 + Math.round(t.cohesion * 2), head: t.sensing > 0.15 || t.memory > 0.25 ? 1 : 0, limb: Math.round(t.mobility * 6), eye: Math.round(t.sensing * 3), arm: Math.round(t.manipulation * 3), mouth: t.ingestion > 0.3 ? 1 : 0 } as Partial<Record<PartKind, number>>)[kind] ?? 0;
    case 'recycler': return ({ filament: 5 + Math.round(t.size * 6), spore: 3 + Math.round(genes / 8) } as Partial<Record<PartKind, number>>)[kind] ?? 0;
    default: return ({ envelope: 1, nucleus: n.parts.includes('compartment') ? 1 : 0, bead: Math.min(14, genes) } as Partial<Record<PartKind, number>>)[kind] ?? 0;
  }
};
const KINDS: PartKind[] = ['ornament', 'store', 'lure', 'cloud', 'bud', 'graft', 'segment', 'finger', 'twig', 'lobe', 'stalk', 'branch', 'leaf', 'crown', 'root', 'module', 'trunk', 'head', 'limb', 'eye', 'arm', 'mouth', 'filament', 'spore', 'envelope', 'nucleus', 'bead'];

/** Chunks nested in chunks: a limb is made of segment chunks, an arm ends in fingers, a branch bears twigs, a leaf has lobes. How many comes from how many genes of the
 *  family the lineage carries (a duplicated gene is a repeated chunk), so a lineage's history is what builds its organs. */
export const NESTS: { sub: PartKind; in: PartKind; niche: EcologicalNode['niche']; family: keyof EcologicalNode['traits']; min: number; max: number; offset: number }[] = [
  { sub: 'segment', in: 'limb', niche: 'ingestor', family: 'mobility', min: 1, max: 4, offset: 0 }, { sub: 'finger', in: 'arm', niche: 'ingestor', family: 'manipulation', min: 1, max: 5, offset: 0 },
  { sub: 'twig', in: 'branch', niche: 'harvester', family: 'branching', min: 0, max: 3, offset: 1 }, { sub: 'lobe', in: 'leaf', niche: 'harvester', family: 'harvest', min: 0, max: 3, offset: 1 }];
const famGenes = (n: EcologicalNode, f: keyof EcologicalNode['traits']) => (n.genome ?? []).filter(g => g.family === f);
export const nestCount = (n: EcologicalNode, sub: PartKind): number => { const d = NESTS.find(x => x.sub === sub); return !d || n.niche !== d.niche ? 0 : Math.max(d.min, Math.min(d.max, (n.genome ? famGenes(n, d.family).length : 1) - d.offset)); };

// Where a chunk arose is found by walking up the first ancestor that still had it. Lineages share ancestry hundreds deep, so each walk is remembered per
// (lineage list, question, starting lineage): one world's 84 bodies then cost one walk per ancestor instead of one per part (27 s became well under a second).
const walkMemo = new WeakMap<object, Map<string, Map<string, { at: EcologicalNode; ancestral: boolean }>>>();
const walkFor = (byId: ReadonlyMap<string, EcologicalNode>, key: string) => { const all = walkMemo.get(byId) ?? walkMemo.set(byId, new Map()).get(byId)!; return all.get(key) ?? all.set(key, new Map()).get(key)!; };
const walkUp = (byId: ReadonlyMap<string, EcologicalNode>, key: string, start: EcologicalNode, has: (q: EcologicalNode) => boolean): { at: EcologicalNode; ancestral: boolean } => {
  const memo = walkFor(byId, key), path: EcologicalNode[] = []; let at = start, res: { at: EcologicalNode; ancestral: boolean } | undefined;
  for (;;) {
    const hit = memo.get(at.id); if (hit) { res = hit; break; }
    path.push(at);
    const p = at.parents.map(id => byId.get(id)).find((q): q is EcologicalNode => !!q && has(q));
    if (!p) { res = { at, ancestral: !at.parents.some(id => byId.has(id)) }; break; }
    at = p;
  }
  for (const q of path) memo.set(q.id, res);
  return res;
};
export function bodyParts(n: EcologicalNode, byId: ReadonlyMap<string, EcologicalNode>): Part[] {
  const parts: Part[] = [], originOf = (key: string, has: (q: EcologicalNode) => boolean) => walkUp(byId, key, n, has);
  const geneOf = (at: EcologicalNode, kind: PartKind, i: number) => { if (REPRO_KINDS.includes(kind)) return undefined; const fam = famGenes(at, FAMILY[kind]), nested = NESTS.some(x => x.sub === kind); return fam.length ? fam[nested ? Math.min(i, fam.length - 1) : (i + hash(`${at.id}:${kind}`)) % fam.length] : undefined; };
  const tuned = (g: Gene | undefined, at: EcologicalNode) => { const now = g && n.genome?.find(x => x.id === g.id); return g && now && g.w > 0.05 ? Math.max(0.6, Math.min(1.6, now.w / g.w)) : 1; };
  for (const kind of KINDS.filter(k => !NESTS.some(x => x.sub === k))) for (let i = 0; i < countOf(n, kind); i++) {
    const { at, ancestral } = originOf(`c|${kind}|${i}`, q => countOf(q, kind) > i);
    // The gene is read at the lineage where the chunk arose: that is the mutation (new, duplicated, transferred or captured) that made it.
    const g = geneOf(at, kind, i);
    parts.push({ id: `${n.id}/${kind}:${i}`, kind, index: i, origin: at.id, originGeneration: at.generation, ancestral, inherited: at.id !== n.id, scale: tuned(g, at), chunk: `${at.id}/${kind}:${i}`, ...(g ? { gene: { id: g.id, arose: g.origin } } : {}) });
  }
  for (const d of NESTS) for (const host of parts.filter(p => p.kind === d.in)) for (let j = 0; j < nestCount(n, d.sub); j++) {
    const { at, ancestral } = originOf(`n|${d.in}|${host.index}|${d.sub}|${j}`, q => countOf(q, d.in) > host.index && nestCount(q, d.sub) > j), g = geneOf(at, d.sub, j), dup = j > 0 && !!g?.origin.startsWith('dup:');
    const first = parts.find(p => p.parent === host.id && p.kind === d.sub && p.index === 0);
    parts.push({ id: `${host.id}/${d.sub}:${j}`, kind: d.sub, index: j, origin: at.id, originGeneration: at.generation, ancestral, inherited: at.id !== n.id, parent: host.id, scale: tuned(g, at),
      chunk: dup && first ? first.chunk : `${at.id}/${d.in}:${host.index}/${d.sub}:${j}`, ...(dup && first ? { copyOf: first.chunk } : {}), ...(g ? { gene: { id: g.id, arose: g.origin } } : {}) });
  }
  // Free grafts: genes beyond the canonical slots of their family, and every gene of a family with no canonical sub-chunk past its first, each a chunk that
  // sits on ANY chunk the lineage had where the gene arose (or an earlier graft: so chunks nest in chunks without a fixed table). Placement is fixed at that
  // lineage and inherited; a descendant that has lost the host chunk loses the graft.
  const gid = (g: Gene) => `${g.id}|${g.origin}`, has = (id: string) => (q: EcologicalNode) => !!q.genome?.some(x => gid(x) === id);
  const graftMemo = new Map<string, Gene[]>();
  const grafts = (m: EcologicalNode): Gene[] => { const kept = graftMemo.get(m.id); if (kept) return kept; const out = graftsOf(m); graftMemo.set(m.id, out); return out; };
  const graftsOf = (m: EcologicalNode) => (Object.keys(m.traits) as (keyof EcologicalNode['traits'])[]).flatMap(f => { const cap = NESTS.find(x => x.family === f); return famGenes(m, f).slice(cap ? cap.offset + cap.max : 1); });
  const originFrom = (key: string, start: EcologicalNode, test: (q: EcologicalNode) => boolean) => walkUp(byId, key, start, test).at;
  const baseMemo = new Map<string, string[]>(); // asked for the same lineage once per graft
  const baseKeys = (m: EcologicalNode): string[] => { const kept = baseMemo.get(m.id); if (kept) return kept; const ps: string[] = []; baseMemo.set(m.id, ps);
    for (const kind of KINDS.filter(k => k !== 'graft' && !NESTS.some(x => x.sub === k))) for (let i = 0; i < countOf(m, kind); i++) ps.push(`${originFrom(`c|${kind}|${i}`, m, q => countOf(q, kind) > i).id}/${kind}:${i}`);
    return ps; };
  const keyMemo = new Map<string, { key: string; at: EcologicalNode }>();
  const keyOf = (g: Gene, from: EcologicalNode): { key: string; at: EcologicalNode } => { const mk = `${gid(g)}@${from.id}`, kept = keyMemo.get(mk); if (kept) return kept; const r = keyOfUncached(g, from); keyMemo.set(mk, r); return r; };
  const keyOfUncached = (g: Gene, from: EcologicalNode): { key: string; at: EcologicalNode } => { const at = originFrom(`g|${gid(g)}`, from, has(gid(g))); return { at, key: `${at.id}/graft:${gid(g)}` }; };
  const hostAt = (g: Gene, at: EcologicalNode): string | undefined => { const mine = grafts(at), k = mine.findIndex(x => gid(x) === gid(g)), cands = [...baseKeys(at), ...mine.slice(0, Math.max(0, k)).map(x => keyOf(x, at).key)]; return cands.length ? cands[hash(`${gid(g)}:host:${at.id}`) % cands.length] : undefined; };
  const placed = new Map(parts.map(p => [p.chunk, p] as const)), depthOf = (p: Part): number => p.depth ?? 0;
  for (const g of grafts(n)) {
    const { at, key } = keyOf(g, n), hostKey = hostAt(g, at), host = hostKey ? placed.get(hostKey) : undefined; if (!host) continue;
    const src = g.origin.startsWith('dup:') ? grafts(at).find(x => x.id === g.origin.slice(4)) : undefined, srcKey = src ? keyOf(src, at).key : undefined;
    const sib = parts.filter(p => p.kind === 'graft' && p.parent === host.id).length, tunedScale = (() => { const then = at.genome?.find(x => gid(x) === gid(g)), now = n.genome?.find(x => gid(x) === gid(g)); return then && now && then.w > 0.05 ? Math.max(0.6, Math.min(1.6, now.w / then.w)) : 1; })();
    const part: Part = { id: `${host.id}/graft:${sib}`, kind: 'graft', index: sib, origin: at.id, originGeneration: at.generation, ancestral: at.id !== n.id && !at.parents.some(id => byId.has(id)), inherited: at.id !== n.id, parent: host.id, host: host.chunk, depth: depthOf(host) + 1, scale: tunedScale,
      chunk: srcKey ?? key, ...(srcKey ? { copyOf: srcKey } : {}), gene: { id: g.id, arose: g.origin } };
    parts.push(part); placed.set(key, part);
  }
  return parts;
}

export interface BodyBubble { x: number; y: number; r: number; part: string; kind: PartKind; fill: string; stroke: string; inner?: boolean }
const wob = (h: number, k: number) => (((h >>> (k % 24)) & 15) - 7.5) / 7.5;
const chain = (out: BodyBubble[], part: Part, col: { fill: string; stroke: string }, x0: number, y0: number, dx: number, dy: number, n: number, r0: number, shrink = 0.8) => { let r = r0; for (let k = 0; k < n; k++) { out.push({ x: x0 + dx * k, y: y0 + dy * k, r, part: part.id, kind: part.kind, fill: col.fill, stroke: col.stroke }); r *= shrink; } };

/** The body as bubbles on a -50..50 square, one group of bubbles per part in the ledger. `upright` stands an eater up on two legs (a sapient body). */
export function bodyBubbles(n: EcologicalNode, parts: Part[], upright = false): BodyBubble[] {
  const t = n.traits, col = lineageColor(n), h = hash(`art:${n.id}`), out: BodyBubble[] = [], of = (k: PartKind) => parts.filter(p => p.kind === k && !p.parent), subs = (host: Part, k: PartKind) => parts.filter(p => p.parent === host.id && p.kind === k);
  if (n.niche === 'harvester') {
    const stalkH = 22 + t.size * 24, leaf = 4 + t.harvest * 7, br = of('branch'), lf = of('leaf');
    for (const p of of('stalk')) chain(out, p, col, 0, 46, 0, -stalkH / 6, 7, 3.2, 0.95);
    br.forEach((p, k) => { const y = 46 - stalkH * (0.25 + 0.7 * (k + 1) / (br.length + 1)), side = k % 2 ? 1 : -1; chain(out, p, col, side * 3, y, side * 4, -1.5, 3, 2.2 * p.scale, 0.85);
      subs(p, 'twig').forEach((tw, m, all) => chain(out, tw, col, side * 11, y - 3, side * (1 + 0.8 * (m - (all.length - 1) / 2)), -2.4, 3, 1.5 * tw.scale, 0.8));
      const l = lf[k]; if (l) { const lr = leaf * (0.8 + 0.4 * ((k + 2) % 3) / 2) * l.scale; out.push({ x: side * 15, y: y - 5, r: lr, part: l.id, kind: 'leaf', fill: col.fill, stroke: col.stroke });
        subs(l, 'lobe').forEach((lo, m, all) => { const a = -Math.PI / 2 + (m - (all.length - 1) / 2) * 1.3; out.push({ x: side * 15 + Math.cos(a) * lr * 0.85, y: y - 5 + Math.sin(a) * lr * 0.85, r: lr * 0.45 * lo.scale, part: lo.id, kind: 'lobe', fill: col.fill, stroke: col.stroke }); }); } });
    for (const p of of('crown')) out.push({ x: 0, y: 46 - stalkH - 3, r: leaf * 0.9, part: p.id, kind: 'crown', fill: col.fill, stroke: col.stroke });
    for (const p of of('root')) chain(out, p, col, -6, 49, 6, 0.5, 3, 2.4, 0.9);
    for (const p of of('module')) out.push({ x: (p.index % 2 ? 1 : -1) * 8, y: 46 - stalkH * 0.5 - p.index * 3, r: 1.7, part: p.id, kind: 'module', fill: col.stroke, stroke: col.stroke, inner: true });
  } else if (n.niche === 'ingestor') {
    const bw = 8 + t.size * 7 + t.cohesion * 3, segs = of('trunk');
    if (upright) {
      segs.forEach((p, k) => out.push({ x: 0, y: 8 - k * (bw * 0.9), r: bw * 0.62, part: p.id, kind: 'trunk', fill: col.fill, stroke: col.stroke }));
      const topY = 8 - (segs.length - 1) * bw * 0.9 - bw * 0.7;
      for (const p of of('head')) out.push({ x: 0, y: topY - 6, r: 7 + t.memory * 6, part: p.id, kind: 'head', fill: col.fill, stroke: col.stroke });
      of('limb').slice(0, 2).forEach((p, k) => { const sd = k ? 1 : -1; out.push({ x: sd * 4, y: 14, r: 4.6 * p.scale, part: p.id, kind: 'limb', fill: col.fill, stroke: col.stroke }); subs(p, 'segment').forEach((sg, j) => chain(out, sg, col, sd * (4 + 1.2 * (1 + 2 * j)), 14 + 3.6 * (1 + 2 * j), sd * 0.6, 3.6, 2, 3.8 * sg.scale * Math.pow(0.88, j), 0.9)); });
      of('arm').slice(0, 2).forEach((p, k) => { const sd = k ? 1 : -1, x0 = sd * bw * 0.7, y0 = topY + 14; out.push({ x: x0, y: y0, r: 3.4 * p.scale, part: p.id, kind: 'arm', fill: col.fill, stroke: col.stroke }); chain(out, p, col, x0 + sd * 4, y0 + 4, sd * 3, 3.5, 2, 2.8 * p.scale, 0.85);
        const ex = x0 + sd * 10, ey = y0 + 11; subs(p, 'finger').forEach((f, m, all) => chain(out, f, col, ex, ey, sd * (0.6 + 0.9 * (m - (all.length - 1) / 2)), 1.8, 2, 1.3 * f.scale, 0.85)); });
      of('eye').forEach((p, k) => out.push({ x: (k - (of('eye').length - 1) / 2) * 5, y: topY - 8, r: 1.9, part: p.id, kind: 'eye', fill: '#fff', stroke: col.stroke, inner: true }));
      for (const p of of('mouth')) out.push({ x: 0, y: topY - 1.5, r: 1.6, part: p.id, kind: 'mouth', fill: col.stroke, stroke: col.stroke, inner: true });
    } else {
      segs.forEach((p, k) => out.push({ x: -bw + (k + 0.5) * (2 * bw / segs.length), y: 0, r: bw / Math.max(1, segs.length) + 4, part: p.id, kind: 'trunk', fill: col.fill, stroke: col.stroke }));
      const legs = of('limb'); legs.forEach((p, k) => { const x0 = -bw * 0.7 + (1.4 * bw * k) / Math.max(1, legs.length - 1), dxl = wob(h, k) * 1.2; out.push({ x: x0, y: 7, r: 3 * p.scale, part: p.id, kind: 'limb', fill: col.fill, stroke: col.stroke }); subs(p, 'segment').forEach((sg, j) => chain(out, sg, col, x0 + dxl * (1 + 2 * j), 7 + 3.4 * (1 + 2 * j), dxl, 3.4, 2, 2.6 * sg.scale * Math.pow(0.88, j), 0.9)); });
      of('arm').forEach((p, k) => { const x0 = bw * 0.7, y0 = -2 + k * 4; out.push({ x: x0, y: y0, r: 2.4 * p.scale, part: p.id, kind: 'arm', fill: col.fill, stroke: col.stroke }); chain(out, p, col, x0 + 4, y0 - 1.5 + k, 4, -1.5 + k, 2, 2 * p.scale, 0.85); subs(p, 'finger').forEach((f, m, all) => chain(out, f, col, x0 + 11, y0 - 3 + k, 1.6, -0.6 + 1.1 * (m - (all.length - 1) / 2), 2, 1.1 * f.scale, 0.85)); });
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
  // Reproductive parts sit where the body's extent puts them: signal organs fanned above, a lure over a plant's crown, a store low in the body, gametes cast around it, buds along its base.
  if (out.length && REPRO_KINDS.some(k => of(k).length)) {
    const body = out.filter(b => !b.inner), top = Math.min(...body.map(b => b.y - b.r)), bottom = Math.max(...body.map(b => b.y + b.r)), left = Math.min(...body.map(b => b.x - b.r)), right = Math.max(...body.map(b => b.x + b.r));
    const mx = (left + right) / 2, my = (top + bottom) / 2, m = n.mating, disp = m?.display ?? 0, inv = m?.investment ?? 0, ring = Math.max(right - left, bottom - top) / 2 + 5;
    const orn = of('ornament'); orn.forEach((p, k) => { const d = k - (orn.length - 1) / 2; out.push({ x: mx + d * 3.4, y: top - 2 - Math.abs(d) * 0.9, r: (1.1 + 2 * disp) * p.scale, part: p.id, kind: 'ornament', fill: col.fill, stroke: col.stroke }); });
    for (const p of of('lure')) out.push({ x: mx + (p.index % 2 ? 1 : -1) * Math.ceil(p.index / 2) * 4, y: top - 3.5, r: (2.4 + disp * 3) * p.scale, part: p.id, kind: 'lure', fill: col.fill, stroke: col.stroke });
    for (const p of of('store')) out.push({ x: mx + (p.index % 2 ? 1 : -1) * Math.ceil(p.index / 2) * 3, y: my + (bottom - my) * 0.35, r: (2 + inv * 3.5) * p.scale, part: p.id, kind: 'store', fill: col.fill, stroke: col.stroke });
    of('cloud').forEach((p, k) => { const a = k * 2.39996 + (hash(p.id) % 7) * 0.1; out.push({ x: mx + Math.cos(a) * ring, y: my + Math.sin(a) * ring * 0.8, r: 0.9, part: p.id, kind: 'cloud', fill: col.stroke, stroke: col.stroke, inner: true }); });
    const buds = of('bud'); buds.forEach((p, k) => out.push({ x: left + (k + 1) * (right - left) / (buds.length + 1), y: bottom + 1.2, r: 1.7 * p.scale, part: p.id, kind: 'bud', fill: col.fill, stroke: col.stroke }));
  }
  // Grafts last, parents before children: each chain grows outward from the farthest bubble of its host, fanned among its siblings, smaller with depth.
  const cx = out.length ? out.reduce((a, b) => a + b.x, 0) / out.length : 0, cy = out.length ? out.reduce((a, b) => a + b.y, 0) / out.length : 0, fan = new Map<string, number>();
  for (const g of parts.filter(p => p.kind === 'graft').sort((p, q) => (p.depth ?? 0) - (q.depth ?? 0))) {
    const hb = out.filter(b => b.part === g.parent); if (!hb.length) continue;
    const tip = hb.reduce((a, b) => (Math.hypot(b.x - cx, b.y - cy) > Math.hypot(a.x - cx, a.y - cy) ? b : a)), k = fan.get(g.parent!) ?? 0; fan.set(g.parent!, k + 1);
    const dl = Math.hypot(tip.x - cx, tip.y - cy) || 1, base = Math.atan2(dl > 1 ? (tip.y - cy) / dl : -1, dl > 1 ? (tip.x - cx) / dl : 0), a = base + (k % 2 ? 1 : -1) * (0.35 + 0.3 * Math.floor(k / 2)) + ((hash(g.id) % 100) / 100 - 0.5) * 0.3;
    const r0 = Math.max(1, 2.4 * g.scale * Math.pow(0.8, (g.depth ?? 1) - 1)), len = 2 + (hash(g.chunk) % 2);
    chain(out, g, col, tip.x + Math.cos(a) * (tip.r + r0), tip.y + Math.sin(a) * (tip.r + r0), Math.cos(a) * r0 * 1.5, Math.sin(a) * r0 * 1.5, len, r0, 0.85);
  }
  return out;
}
