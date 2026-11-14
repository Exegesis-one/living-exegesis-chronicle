// Synthetic instrumentation only. No live-world histories or institution claims.
import { mkdirSync, writeFileSync } from 'node:fs';
import { BASINS, type SapienceVector } from '../src/lib/civilization-affordance';
import { phasePressureOf } from '../src/lib/phase-pressure';
import { runPreservationAudit, type AuditPopulation } from '../src/lib/phase-activation-audit';

const withSurplus = (v: SapienceVector, s: number): SapienceVector => [v[0], v[1], v[2], v[3], s];
const keeper: AuditPopulation = { id: 'memory-keeper', vector: withSurplus(BASINS['memory-keeper'], 0.25), phase: 'active' };
const hermit: AuditPopulation = { id: 'deepcraft-hermit', vector: withSurplus(BASINS['deepcraft-hermit'], 0.035), phase: 'latent' };
const edge = { sourceId: keeper.id, targetId: hermit.id };
const pair = runPreservationAudit([keeper, hermit], [edge]);
const noContact = runPreservationAudit([keeper, hermit], []);
const near = Array.from({ length: 8 }, (_, i): AuditPopulation => ({ ...hermit, id: `near:${i}` }));
const deep = Array.from({ length: 3 }, (_, i): AuditPopulation => ({ ...hermit, id: `deep:${i}`, vector: withSurplus(hermit.vector, -0.05) }));
const cascadeContacts = near.map((p, i) => ({ sourceId: i === 0 ? keeper.id : near[i - 1]?.id ?? keeper.id, targetId: p.id }));
const cascade = runPreservationAudit([keeper, { ...keeper, id: 'second-active' }, ...near, ...deep], cascadeContacts, 20);
const calibration = [25, 50, 100, 200].map(k => ({ k,
  deep100: phasePressureOf(Array.from({ length: 100 }, (_, i) => ({ id: `d:${i}`, phase: 'latent' as const, surplus: -0.05 })), k).worldPhasePressure,
  near100: phasePressureOf(Array.from({ length: 100 }, (_, i) => ({ id: `n:${i}`, phase: 'latent' as const, surplus: 0.038 })), k).worldPhasePressure }));
const report = { kind: 'controlled-synthetic-audit', pair, noContact, cascade, calibration };
mkdirSync('.lovable', { recursive: true });
writeFileSync('.lovable/phase-pressure-audit.json', JSON.stringify(report, null, 2));
const text = `# PhasePressure and preservation activation audit

Controlled synthetic scenario, not a generated world or empirical institution history.

- Formula: sum exp(-k * (0.04 - surplus)) over explicitly latent populations.
- Default k = 100 is provisional (e-folding distance 0.01), not a probability calibration.
- Pair: initial pressure ${pair.timeline[0]?.pressure.worldPhasePressure.toFixed(6)}; activation generation ${pair.births[0]?.generation}; surplus 0.035 -> 0.045; faculties unchanged.
- No-contact control: ${noContact.births.length} activations.
- Cascade: two initial active + eleven latent (eight near, three deep); activation generations ${cascade.births.map(b => b.generation).join(', ')}.
- At generation 10: ${cascade.timeline[10]?.pressure.latentCount} latent remain; at generation 20: ${cascade.timeline[20]?.pressure.latentCount} latent remain.
- Pressure falls after successful activation because activated populations leave the latent sum; this is not a decline in active civilization strength.

## Limits
Preservation savings of 0.01, two-generation commissioning, permanent retention and chain contacts are supplied assumptions. The donor is not donating calories: this scenario posits avoided waste. Material costs, route formation, maintenance, population growth and institutional ignition are not simulated. This verifies the phase transition and contact timing, not naturally emerging institutions or proof of eight awakenings in a real world. No frozen/tense/powder-keg cutoffs were invented; raw pressure and mean potential remain visible.

## Sensitivity
${calibration.map(c => `- k=${c.k}: 100 deep-deficit populations=${c.deep100.toFixed(6)}; 100 near-boundary populations=${c.near100.toFixed(6)}`).join('\n')}
`;
writeFileSync('.lovable/phase-pressure-audit.md', text);
console.log(text);