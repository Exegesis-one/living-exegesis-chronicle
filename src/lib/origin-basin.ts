// Where the first cells sit in the space of starts the world could have had. The chemistry (abiogenesis.ts) is one path; this runs it again from nearby starts (more or less feedstock,
// a stronger or weaker supply, faster or slower decay, a steadier or wilder supply) and sorts where each ends: no enclosed copier (dead), an enclosed copier that never integrates a partner
// (a LUCA-only state), or a host that has taken its partner in (a LECA state). The basin of an end state is the share of starts that fall into it; its depth is how far past the thresholds
// those starts land. Nothing here is a label: the thresholds are the same ones the descent already uses, the spread of starts is set by how restless the substrate is (cooling, coupling), and
// every start is a seeded stream, so a world always has the same basin. Engine posits (stated): the number of starts, how the spread follows the substrate, the depth scale.
import { synthesize, type Start } from './abiogenesis';
import { rng, hash } from './library';
import type { Cascade } from './glob-cascade';
import type { ChemicalState } from './descent-types';

/** on: run the basin and let the descent be priced by it (off: the worlds as first baked); PRICE: how much dearer every body part is where the origin is shallow (engine posit). */
export const BASIN = { on: false, PRICE: 1.5 };
export interface OriginBasin {
  runs: number; dead: number; replicator: number; compartmented: number;
  /** Share of starts that end as a compartmented host (LECA). */
  width: number;
  /** How far past the thresholds those starts end, 0..1 (log scale; 1 is two orders of magnitude clear). */
  depth: number;
  /** How restless the world's starts were. */
  spread: number;
  /** width * depth: what the origin can carry forward. */
  capacity: number;
}
const norm = (x: number) => x / (1 + x);
/** Rounds a host needs to take its partner in: the gain leca.ts's loop uses, less the share of the partner that decay carries off each round (engine posit: 0.05 of the cooling rate, scaled by this start's decay),
 *  without that loop's floor. Infinity when the gain never beats the loss: the enclosed copier stays a copier. */
export const integrationRounds = (coupling: number, q: ChemicalState, cooling: number, decay = 1): number => { const k = coupling * norm(q.catalysts) * 0.12 - 0.05 * cooling * decay; return k <= 1e-9 ? Infinity : Math.log(0.9) / Math.log(1 - Math.min(0.999, k)); };

export function originBasin(c: Cascade, runs = 24): OriginBasin {
  const s = c.substrate, spread = Math.min(0.9, 0.25 + 1.2 * s.cooling + 0.3 * (1 - s.coupling));
  let dead = 0, replicator = 0, compartmented = 0, margin = 0;
  for (let k = 0; k < runs; k++) {
    const u = rng(hash(`${c.bioSeed.id}:basin:${k}`)), z = () => u() * 2 - 1;
    const start: Start = { feed: Math.exp(spread * z()), energy: Math.exp(spread * z()), decay: Math.exp(spread * z()), wobble: Math.min(0.95, spread * (0.5 + u())), stream: `basin:${k}` };
    const r = synthesize(c, 192, start);
    if (!r.protocell) { dead++; continue; }
    const q = r.final, rounds = integrationRounds(s.coupling, q, s.cooling, start.decay);
    if (!(rounds <= 128)) { replicator++; continue; }
    compartmented++; margin += Math.log10(Math.max(1, Math.min(q.templates / 0.15, q.catalysts / 0.06, q.boundaries / 0.12)));
  }
  const width = compartmented / runs, depth = compartmented ? Math.min(1, margin / compartmented / 2) : 0;
  return { runs, dead, replicator, compartmented, width, depth, spread, capacity: width * depth };
}
