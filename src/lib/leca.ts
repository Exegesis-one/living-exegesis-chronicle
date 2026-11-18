// Generalized common ancestor: functional inheritance/containment/energetics/organization, not an
// Earth taxon. Endosymbiotic energetic integration follows the hypothesis of Lane & Martin (2010);
// all numerical thresholds and the non-Earth generalization are this engine's own posits.
import { synthesize } from './abiogenesis';
import type { Cascade } from './glob-cascade';
import type { CellOrigin, DescentRecord, GeneralizedCell } from './descent-types';
import { firstCells } from './first-cell';
import { BASIN, originBasin } from './origin-basin';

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
  let integration = 0, parent = microbialId, iterations = 0;
  // Weakly coupled worlds integrate slowly but are given geological time rather than discarded;
  // past the first 64 rounds only every 32nd round (and the last) is recorded, to keep the replay legible.
  for (let i = 0; i < 1024; i++) {
    integration += (1 - integration) * s.coupling * norm(q.catalysts) * 0.12;
    iterations = i + 1;
    if (i >= 64 && integration >= 0.1) break;
    if (i >= 64 && i % 32 !== 0) continue;
    const id = `cell:integration:${i}`;
    records.push({ id, parents: [parent, ...(i === 0 ? [partner] : [])], step: 195 + i, domain: 'cell', process: 'host–partner integration', parts: ['template', 'envelope', 'catalyst', 'compartment', 'tether'],
      values: { integration }, reason: 'Retained partner turnover increases coupled energy availability; integration accumulates, rather than arriving at a named epoch.' });
    parent = id;
  }
  if (integration < 0.1) return { chemistry, records, faults: ['Host–partner integration did not support a compartmentalized ancestor.'] };
  const compartments = 2 + Math.floor(integration * 4), cells = firstCells(c, q, integration, iterations, compartments);
  const ancestor: GeneralizedCell = { id: 'cell:gca', parents: [parent],
    core: { fidelity: s.fidelity, redundancy: norm(q.templates) },
    boundary: { retention: norm(q.boundaries), permeability: s.coupling, flexibility: 1 - s.stick },
    metabolism: { throughput: integration, harvest: norm(q.catalysts), ingestion: s.coupling * (1 - s.stick) },
    organization: { compartments, coupling: integration * s.coupling }, genes: [...cells.host, ...cells.organelle],
    parts: ['template', 'envelope', 'catalyst', 'compartment', 'tether', 'axis'] };
  const basin = BASIN.on ? originBasin(c) : undefined; if (basin) ancestor.capacity = basin.capacity;
  records.push({ id: ancestor.id, parents: ancestor.parents, step: 259, domain: 'cell', process: 'generalized compartmentalized common ancestor', parts: ancestor.parts,
    values: { throughput: integration, harvest: ancestor.metabolism.harvest, ingestion: ancestor.metabolism.ingestion, flexibility: ancestor.boundary.flexibility }, reason: 'One inherited chassis retains both external-energy harvesting and flexible uptake potentials; plant-like and animal-like are later ecological strategies.' });
  records.push({ id: 'genome:luca', parents: [microbialId], step: 193, domain: 'cell', process: 'first genome', parts: ['template', 'catalyst', 'envelope'], values: { genes: cells.sizes.luca, limit: cells.limit }, reason: cells.events[0]?.note ?? '' },
    { id: 'genome:leca', parents: [ancestor.id], step: 259, domain: 'cell', process: 'first compartmentalized genome', parts: ['template', 'compartment'], values: { host: cells.sizes.host, organelle: cells.sizes.organelle, moved: cells.events.filter(e => e.kind === 'relocate').length }, reason: cells.events.filter(e => e.kind === 'engulf' || e.kind === 'compartments').map(e => e.note).join('; ') });
  if (basin) records.push({ id: 'basin:origin', parents: [ancestor.id], step: 259, domain: 'cell', process: 'basin of the first cells', parts: ['template', 'compartment'],
    values: { width: basin.width, depth: basin.depth, capacity: basin.capacity, dead: basin.dead, replicator: basin.replicator, compartmented: basin.compartmented }, reason: `From ${basin.runs} nearby starts (spread ${basin.spread.toFixed(2)}): ${basin.compartmented} end as a host that has taken its partner in, ${basin.replicator} stay enclosed copiers, ${basin.dead} never enclose; the ones that compartment land ${basin.depth.toFixed(2)} of the way to two orders of magnitude past the thresholds.` });
  return { chemistry, records, ancestor, cells, faults, ...(basin ? { basin } : {}) };
}