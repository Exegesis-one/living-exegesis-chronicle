// The one shape every "genetic" domain shares: a node that DIVIDES, each daughter inheriting the
// parent's whole structure with a single change, and a selector that keeps the daughters which fit
// their environment better. Phonemes, signs, tools and buildings are all meant to grow through this,
// so no domain's finished stock is ever handed out: it is the surviving end of a recorded descent.
//
// Nothing here knows any domain. A domain supplies three things:
//   - the root (its earliest, least differentiated state),
//   - `vary`: how one state changes by one step, returning what changed,
//   - `fitness`: how well a state does its job in its world, with the reasons.
// The loop is deterministic (same spec, same descent) and records EVERY division, kept or dropped,
// because the record is what the loading replay is meant to show: it must be the real descent, not a
// picture of one. Dropped daughters are kept in the trace with the fitness they failed on.
//
// This is the engine's own posit of how a lineage runs (variation, then selection against fit); it is
// not a claim about any real species. Pure, read-time, nothing saved, wired into nothing.
import { hash, rng } from './library';

export interface Fitness { score: number; parts: Record<string, number> }
export interface LineageNode<T> {
  id: string; parent?: string; generation: number;
  traits: T;
  /** What changed from the parent, in words (the root says it is the root). */
  change: string;
  fitness: Fitness;
}
export interface Division { generation: number; parent: string; child: string; change: string; fitness: number; parentFitness: number; kept: boolean }
export interface Lineage<T> {
  /** Every node ever made, root first, in order of birth. */
  nodes: LineageNode<T>[];
  /** Every division in order, kept or dropped. */
  trace: Division[];
  /** The nodes still standing at the end, best first. */
  survivors: LineageNode<T>[];
}
export interface LineageSpec<T> {
  seed: string;
  root: T;
  vary: (traits: T, r: () => number) => { traits: T; change: string } | undefined;
  fitness: (traits: T) => Fitness;
  generations: number;
  /** How many nodes survive each round. */
  width: number;
  /** Daughters made by each survivor per round. */
  daughters?: number;
}

export function evolveLineage<T>(spec: LineageSpec<T>): Lineage<T> {
  const daughters = spec.daughters ?? 2;
  const nodes: LineageNode<T>[] = [], trace: Division[] = [];
  const root: LineageNode<T> = { id: 'n0', generation: 0, traits: spec.root, change: 'the root: undifferentiated', fitness: spec.fitness(spec.root) };
  nodes.push(root);
  let standing = [root];
  for (let g = 1; g <= spec.generations; g++) {
    const born: LineageNode<T>[] = [];
    for (const p of standing) {
      for (let d = 0; d < daughters; d++) {
        const r = rng(hash(`${spec.seed}:lineage:${g}:${p.id}:${d}`));
        const v = spec.vary(p.traits, r);
        if (!v) continue; // this state has no step left to take
        const child: LineageNode<T> = { id: `n${nodes.length}`, parent: p.id, generation: g, traits: v.traits, change: v.change, fitness: spec.fitness(v.traits) };
        nodes.push(child); born.push(child);
      }
    }
    // Selection: parents compete with their own daughters, so a change that fits worse is dropped
    // and the parent stands; ties go to the older node (no change for nothing).
    const pool = [...standing, ...born].sort((a, b) => b.fitness.score - a.fitness.score || a.generation - b.generation || (a.id < b.id ? -1 : 1));
    const keep = new Set(pool.slice(0, spec.width).map(n => n.id));
    for (const c of born) {
      const p = nodes.find(n => n.id === c.parent)!;
      trace.push({ generation: g, parent: c.parent!, child: c.id, change: c.change, fitness: c.fitness.score, parentFitness: p.fitness.score, kept: keep.has(c.id) });
    }
    standing = pool.slice(0, spec.width);
  }
  return { nodes, trace, survivors: standing };
}
