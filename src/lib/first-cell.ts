// The first cells as gene sets, not just numbers. Same chemistry, same integration loop as leca.ts;
// this adds what the cell is made of and what happens to those genes on the way to the first
// compartmentalized ancestor, so the load screen can draw exactly the model's own events.
//  - LUCA: the enclosed replicator's gene set. How many genes it can hold is bounded by the error
//    threshold (Eigen 1971): with per-copy fidelity f a genome can grow only to about ln(σ)/(1−f)
//    units before copying errors erase it, σ being how much better the best copier is than the rest
//    (here, catalytic throughput). The per-unit scale (8 genes) is an engine posit.
//  - Function classes (copy, build, catalyse, repair, envelope, exchange, harvest, regulate) get shares
//    of the genome in proportion to what the chemistry actually retained. They are functions, not Earth genes.
//  - A specialist partner descends from the same LUCA and loses what it does not need (reductive evolution).
//  - Host and partner exchange genes where the solvent couples them (horizontal transfer); the host takes
//    the partner in when integration crosses its threshold, and most partner genes then move to the host
//    (endosymbiotic gene transfer), energy-harvest genes staying behind in the organelle more often than
//    not (co-location for redox regulation, Allen 1993; Lane & Martin 2010). All rates are engine posits.
import { hash, rng } from './library';
import type { Cascade } from './glob-cascade';
import type { ChemicalState, OrganismTraits } from './descent-types';

export type Fn = 'copy' | 'build' | 'catalyse' | 'repair' | 'envelope' | 'exchange' | 'harvest' | 'regulate';
export const FNS: readonly Fn[] = ['copy', 'build', 'catalyse', 'repair', 'envelope', 'exchange', 'harvest', 'regulate'];
/** Which functional classes carry an organism trait afterwards; copy, build and catalyse are housekeeping. */
export const FN_TRAIT: Partial<Record<Fn, keyof OrganismTraits>> = { envelope: 'flexibility', exchange: 'ingestion', harvest: 'harvest', repair: 'cohesion', regulate: 'sensing' };
export interface CellGene { id: string; fn: Fn; origin: string; family?: keyof OrganismTraits }
export interface FirstCellEvent { at: number; kind: 'enclose' | 'specialise' | 'duplicate' | 'loss' | 'transfer' | 'engulf' | 'relocate' | 'compartments'; fn?: Fn; gene?: string; note: string }
export interface FirstCells {
  limit: number; luca: CellGene[]; partnerStart: CellGene[]; partner: CellGene[]; host: CellGene[]; organelle: CellGene[]; events: FirstCellEvent[];
  integration: number; compartments: number; sizes: { luca: number; host: number; partner: number; organelle: number };
}
const norm = (x: number) => x / (1 + x);

export function firstCells(c: Cascade, q: ChemicalState, integration: number, iterations: number, compartments: number): FirstCells {
  const s = c.substrate, u = rng(hash(`${c.bioSeed.id}:first-cells`)), events: FirstCellEvent[] = [];
  const sigma = 1 + 9 * norm(q.catalysts), limit = Math.max(24, Math.min(600, Math.floor(8 * Math.log(sigma) / Math.max(0.02, 1 - s.fidelity))));
  const size = Math.max(16, Math.floor(limit * (0.35 + 0.65 * norm(q.templates))));
  const share: Record<Fn, number> = { copy: norm(q.templates), build: norm(q.polymers), catalyse: norm(q.catalysts), repair: s.fidelity * 0.5, envelope: norm(q.boundaries),
    exchange: s.coupling * (1 - s.stick) + 0.05, harvest: 0.3 * norm(q.catalysts) * (0.5 + s.coupling), regulate: 0.1 };
  const total = FNS.reduce((a, f) => a + share[f], 0), counts = Object.fromEntries(FNS.map(f => [f, Math.max(1, Math.floor(size * share[f] / total))])) as Record<Fn, number>;
  let have = FNS.reduce((a, f) => a + counts[f], 0);
  const order = [...FNS].sort((a, b) => share[b] - share[a]);
  for (let i = 0; have < size; i++, have++) counts[order[i % order.length]!]++;
  const mk = (fn: Fn, n: number, origin: string): CellGene => ({ id: `${fn}:${n}`, fn, origin, ...(FN_TRAIT[fn] ? { family: FN_TRAIT[fn]! } : {}) });
  const luca: CellGene[] = []; for (const f of FNS) for (let i = 0; i < counts[f]; i++) luca.push(mk(f, i, 'luca'));
  events.push({ at: 193, kind: 'enclose', note: `An enclosed replicator holds ${luca.length} genes (the error threshold allows about ${limit}): ${FNS.map(f => `${counts[f]} ${f}`).join(', ')}` });
  // The specialist keeps what catalysis and energy need, and most of the rest only by chance.
  let partner = luca.filter(g => g.fn === 'catalyse' || g.fn === 'harvest' || g.fn === 'build' || u() < 0.3).map(g => ({ ...g, origin: `partner:${g.id}` }));
  const partnerStart = partner.map(g => ({ ...g }));
  events.push({ at: 194, kind: 'specialise', note: `A specialist descends from it and keeps ${partner.length} of the ${luca.length} genes` });
  let host: CellGene[] = luca.map(g => ({ ...g })), next = 1000;
  const pDup = 0.04 + (1 - s.fidelity) * 0.2, pTransfer = 0.05 * s.coupling + 0.01, shown = Math.min(iterations, 64);
  for (let i = 0; i < shown; i++) {
    const at = 195 + i, r = u();
    if (r < pDup && host.length < limit) { const g = host[Math.floor(u() * host.length)]!, n = { ...g, id: `${g.fn}:${next++}`, origin: `dup:${g.id}` }; host.push(n); events.push({ at, kind: 'duplicate', fn: g.fn, gene: n.id, note: `host copies ${g.id}` }); }
    else if (r < pDup + 0.06 && host.length > 12) { const k = Math.floor(u() * host.length), g = host[k]!; if (g.fn !== 'copy' && host.filter(h => h.fn === g.fn).length > 1) { host.splice(k, 1); events.push({ at, kind: 'loss', fn: g.fn, gene: g.id, note: `host loses ${g.id}` }); } }
    else if (r < pDup + 0.06 + pTransfer && partner.length) {
      const g = partner[Math.floor(u() * partner.length)]!;
      if (!host.some(h => h.id === g.id) && host.length < limit) { host.push({ ...g, origin: `transfer:${g.id}` }); events.push({ at, kind: 'transfer', fn: g.fn, gene: g.id, note: `the solvent couples them: host takes ${g.id} from the partner` }); }
    }
    if (u() < 0.04 && partner.some(g => g.fn === 'copy' || g.fn === 'envelope')) { const k = partner.findIndex(g => g.fn === 'copy' || g.fn === 'envelope'); const g = partner[k]!; partner.splice(k, 1); events.push({ at, kind: 'loss', fn: g.fn, gene: `partner:${g.id}`, note: `the partner drops ${g.id}` }); }
  }
  // Integration crosses its threshold: the host takes the partner in, and its genes move to the host or stay.
  const at = 195 + iterations, pStay = 0.7, pMove = Math.min(0.95, 0.5 + 0.4 * integration), organelle: CellGene[] = [];
  events.push({ at, kind: 'engulf', note: `The host takes in the partner (integration ${integration.toFixed(2)}) with ${partner.length} genes` });
  for (const g of partner) {
    const stays = g.fn === 'harvest' ? u() < pStay : u() > pMove;
    if (stays) organelle.push(g);
    else if (host.some(h => h.id === g.id || h.origin === `transfer:${g.id}`)) events.push({ at, kind: 'relocate', fn: g.fn, gene: g.id, note: `${g.id} was already held by the host` });
    else if (host.length >= limit) events.push({ at, kind: 'loss', fn: g.fn, gene: `partner:${g.id}`, note: `${g.id} is lost: the host is at its error-threshold limit` });
    else { host.push({ ...g, origin: `endosymbiotic:${g.id}` }); events.push({ at, kind: 'relocate', fn: g.fn, gene: g.id, note: `${g.id} moves to the host` }); }
  }
  events.push({ at, kind: 'compartments', note: `${compartments} compartments; the host keeps ${host.length} genes and the organelle ${organelle.length}` });
  partner = partner.slice();
  return { limit, luca, partnerStart, partner, host, organelle, events, integration, compartments, sizes: { luca: luca.length, host: host.length, partner: partner.length, organelle: organelle.length } };
}
