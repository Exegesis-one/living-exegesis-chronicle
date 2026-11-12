// Generalized common ancestor: functional inheritance/containment/energetics/organization, not an
// Earth taxon. Endosymbiotic energetic integration follows the hypothesis of Lane & Martin (2010);
// all numerical thresholds and the non-Earth generalization are this engine's own posits.
import { synthesize } from './abiogenesis';
import type { Cascade } from './glob-cascade';
import type { CellOrigin, DescentRecord, GeneralizedCell } from './descent-types';

export function deriveLECA(c: Cascade): CellOrigin {
  const chemistry = synthesize(c), records: DescentRecord[] = [], faults: string[] = [];
  if (!chemistry.protocell) return { chemistry, records, faults: ['No retained autocatalytic protocell emerged within the reaction budget.'] };
  const s = c.substrate, q = chemistry.final;
  const norm = (x: number) => x / (1 + x);
  const microbialId = 'cell:microbial';
  records.push({ id: microbialId, parents: [chemistry.protocell], step: 193, domain: 'cell', process: 'competitive enclosed replication', parts: ['template', 'envelope', 'catalyst'],
    values: { fidelity: s.fidelity, retention: norm(q.boundaries), throughput: norm(q.catalysts) }, reason: 'Enclosures retain a replicator and its catalysts; throughput is paid by the prior reaction network.' });
  // Separate energetic partner and host are actual records, not a retrospective invented ancestry.
  const partner = 'cell:energetic-partner';
  records.push({ id: partner, parents: [microbialId], step: 194, domain: 'cell', process: 'retained catalytic specialist', parts: ['template', 'catalyst', 'envelope'],
    values: { coupling: s.coupling, throughput: norm(q.catalysts + q.templates) }, reason: 'A retained specialist concentrates catalytic turnover; compatibility is the existing solvent coupling.' });
  let integration = 0, parent = microbialId;
  // Weakly coupled worlds integrate slowly but are given geological time rather than discarded;
  // past the first 64 rounds only every 32nd round (and the last) is recorded, to keep the replay legible.
  for (let i = 0; i < 1024; i++) {
    integration += (1 - integration) * s.coupling * norm(q.catalysts) * 0.12;
    if (i >= 64 && integration >= 0.1) break;
    if (i >= 64 && i % 32 !== 0) continue;
    const id = `cell:integration:${i}`;
    records.push({ id, parents: [parent, ...(i === 0 ? [partner] : [])], step: 195 + i, domain: 'cell', process: 'host–partner integration', parts: ['template', 'envelope', 'catalyst', 'compartment', 'tether'],
      values: { integration }, reason: 'Retained partner turnover increases coupled energy availability; integration accumulates, rather than arriving at a named epoch.' });
    parent = id;
  }
  if (integration < 0.1) return { chemistry, records, faults: ['Host–partner integration did not support a compartmentalized ancestor.'] };
  const ancestor: GeneralizedCell = { id: 'cell:gca', parents: [parent],
    core: { fidelity: s.fidelity, redundancy: norm(q.templates) },
    boundary: { retention: norm(q.boundaries), permeability: s.coupling, flexibility: 1 - s.stick },
    metabolism: { throughput: integration, harvest: norm(q.catalysts), ingestion: s.coupling * (1 - s.stick) },
    organization: { compartments: 2 + Math.floor(integration * 4), coupling: integration * s.coupling },
    parts: ['template', 'envelope', 'catalyst', 'compartment', 'tether', 'axis'] };
  records.push({ id: ancestor.id, parents: ancestor.parents, step: 259, domain: 'cell', process: 'generalized compartmentalized common ancestor', parts: ancestor.parts,
    values: { throughput: integration, harvest: ancestor.metabolism.harvest, ingestion: ancestor.metabolism.ingestion, flexibility: ancestor.boundary.flexibility }, reason: 'One inherited chassis retains both external-energy harvesting and flexible uptake potentials; plant-like and animal-like are later ecological strategies.' });
  return { chemistry, records, ancestor, faults };
}