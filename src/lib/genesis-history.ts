// Cinema is a projection over real engine records. It does not fabricate missing evolutionary bridges.
import type { AmnesiacState } from './amnesiac';
import { worldSeedOf } from './community-text';
import { planetaryAffordanceOf } from './planetary-affordance';
import { globCascade } from './glob-cascade';
import { biology } from './organism-lineage';
import { positSapientBody } from './sapient-body';
import { carryingOf } from './signal-channels';
import { phonemeLineage } from './phoneme-lineage';
import { ledgerOf } from './events';
import { originDescription, renderReplicator } from './replicators';
import { composePrimitives, type Composition } from './genesis-primitives';

export interface GenesisFrame { id: string; epoch: string; label: string; detail: string; sourceIds: string[]; compositions: Composition[]; focus: number; gap?: boolean }
export interface GenesisHistory { seed: number; frames: GenesisFrame[] }
export function genesisHistory(s: AmnesiacState): GenesisHistory {
  if (s.descent) {
    const d = s.descent, c = globCascade(d.seed, d.pav);
    const frames: GenesisFrame[] = c.rounds.map((globs, round) => ({ id: `physical:${round}`, epoch: 'Physical descent', label: round ? `Division ${round}` : 'The first substrate', detail: `${d.pav.fluidMedium} · ${d.pav.mineralPrecipitation}`, sourceIds: globs.map(g => g.id), focus: 0,
      compositions: globs.map(g => composePrimitives(g.id, g.id, g.parent ? [g.parent] : [], 0, g.density)) }));
    for (const n of d.records) {
      const density = n.values['flexibility'] ?? n.values['retention'] ?? 0.5;
      const composed = composePrimitives(n.id, n.process, n.parents, n.parts.length, density, (n.values['branching'] ?? 0) > 0.4);
      // Only render primitives actually afforded by this recorded state.
      const marks = composed.marks.filter(m => n.parts.includes(m.kind));
      frames.push({ id: n.id, epoch: n.domain === 'chemistry' ? 'Origin of life' : n.domain === 'cell' ? 'Common ancestry' : n.domain === 'ecology' ? 'Ecological radiation' : n.domain === 'body' ? 'Body and sensorium' : n.domain === 'tool' ? 'Tools and material work' : n.domain === 'mind' ? 'Public thought and self-report' : 'Working language',
        label: n.process, detail: `${n.reason} ${Object.entries(n.values).map(([key, value]) => `${key}: ${value.toFixed(3)}`).join(' · ')}`, sourceIds: [n.id, ...n.parents], focus: 0, compositions: [{ ...composed, marks }] });
    }
    for (const fault of d.faults) frames.push({ id: `fault:${frames.length}`, epoch: 'Unresolved transition', label: 'A transition did not occur', detail: fault, gap: true, sourceIds: [], focus: 0, compositions: [] });
    // The ordinary town's legacy institutions remain separate until their actual generation is replaced.
    frames.push({ id: 'settlement-gap', epoch: 'Settlement history', label: 'Existing settlement systems', detail: 'Residents inherit the new biological lineage and learn native forms through recorded encounters. Existing town trades, buildings and belief generation still use the earlier rules.', gap: true, sourceIds: [], compositions: [], focus: 0 });
    return { seed: d.seed, frames };
  }
  const seed = worldSeedOf(s), pav = planetaryAffordanceOf(s), cascade = globCascade(seed, pav);
  const bio = biology(seed, cascade), body = positSapientBody(seed, carryingOf(pav));
  const signals = phonemeLineage(seed, body, pav, body.channels);
  const frames: GenesisFrame[] = [];
  for (const [round, globs] of cascade.rounds.entries()) {
    frames.push({ id: `physical:${round}`, epoch: 'Physical descent', label: round ? `Division ${round}` : 'The first substrate',
      detail: `${pav.fluidMedium} · ${pav.mineralPrecipitation} · ${globs.length} pieces`,
      sourceIds: globs.map(g => g.id), focus: Math.max(0, globs.findIndex(g => g.id === cascade.bioSeed.id)),
      compositions: globs.map(g => composePrimitives(g.id, g.id, g.parent ? [g.parent] : [], 0, g.density)) });
  }
  frames.push({ id: 'abiogenesis-gap', epoch: 'Origin of life', label: 'From retained pattern to inheritance',
    detail: 'Chemical synthesis, polymerization and encapsulation are not yet simulated. The biological model starts with replicating cells.', gap: true,
    sourceIds: [cascade.bioSeed.id], focus: 0, compositions: [composePrimitives(cascade.bioSeed.id, 'Retained physical pattern', [], 0, cascade.bioSeed.density)] });
  // Every generation is retained, not a selection of narrated milestones.
  for (const g of bio.trace) {
    const parent = g.gen === 1 ? cascade.bioSeed.id : `bio:${g.gen - 1}`;
    const id = `bio:${g.gen}`;
    frames.push({ id, epoch: 'Biological inheritance', label: `Generation ${g.gen}`, sourceIds: [id, parent], focus: 0,
      detail: `Copy damage ${g.load.toFixed(2)} · fitness ${g.fitness.toFixed(3)} · ${g.fusions} exchanges`,
      compositions: [composePrimitives(id, 'Replicating population', [parent], 2, bio.env.optimum[1] ?? 0.5)] });
  }
  frames.push({ id: 'body-gap', epoch: 'Body and sensorium', label: `${body.mouth} · ${body.rearing}`, gap: true,
    detail: 'This checked body is a posit, not yet a descendant of the biological population. Plant, animal and viral clades are not linked here.',
    sourceIds: [], focus: 0, compositions: [composePrimitives('body-posit', body.mouth, [], 7, bio.env.optimum[1] ?? 0.5)] });
  for (let generation = 0; generation <= 60; generation++) {
    const nodes = signals.lineage.nodes.filter(n => n.generation === generation);
    if (!nodes.length) continue;
    frames.push({ id: `signals:${generation}`, epoch: 'Signals and distinctions', label: `Signal descent ${generation}`, focus: 0,
      sourceIds: nodes.map(n => `signal:${n.id}`), detail: nodes.map(n => n.change).join(' · '),
      compositions: nodes.map(n => composePrimitives(`signal:${n.id}`, n.change, n.parent ? [`signal:${n.parent}`] : [],
        3 + Math.min(4, Object.values(n.traits.forms).reduce((sum, f) => sum + f.units.length, 0) / 4), 0.5)) });
  }
  frames.push({ id: 'settlement-gap', epoch: 'Settlement history', label: 'The recorded inhabited world', gap: true,
    detail: 'The existing settlement simulation has no ancestry edge to the preceding body and signal model.', sourceIds: [], compositions: [], focus: 0 });
  return { seed, frames };
}
export function recordedGenesisFrames(s: AmnesiacState): GenesisFrame[] {
  const frames: GenesisFrame[] = ledgerOf(s).map(e => ({ id: `event:${e.id}`, epoch: 'Recorded encounters', label: `Year ${e.year} · ${e.kind}`,
    detail: e.text, sourceIds: [e.id, ...(e.witnesses ?? [])], focus: 0,
    compositions: (e.witnesses ?? []).map(id => composePrimitives(id, id, [], 6, 0.5)) }));
  for (const n of s.world?.knowledge?.nodes ?? []) frames.push({ id: `culture:${n.id}`, epoch: n.domain === 'lexicon' ? 'Dictionary usages' : 'Cultural inheritance',
    label: n.domain === 'lexicon' ? n.payload.phonemes.join(' ') : n.domain, detail: `${renderReplicator(s, n)} ${originDescription(s, n)}`,
    sourceIds: [n.id, ...n.parentIds, n.contributorId], focus: 0,
    compositions: [composePrimitives(n.id, n.domain, n.parentIds, 4 + Math.min(4, n.generation), 0.5)] });
  return frames;
}