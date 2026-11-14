import type { GenesisFrame, GenesisHistory } from './genesis-history';
import type { NativeCivilization } from './native-civilization';
import { nativeGenesisHistory } from './native-genesis';
import { detectAnomalies } from './anomaly-archive';
import { contestedCauses } from './contested-causes';
import { commentaryOf } from './commentary-record';

/** Camera selection only: the complete simulation and all source addresses remain intact. */
export function evolutionaryOverture(w: NativeCivilization): GenesisHistory {
  const history = nativeGenesisHistory(w);
  const keep = new Set<string>();
  const seenNiches = new Set<string>(), seenParts = new Set<string>(), seenEvents = new Set<string>();
  const scores = new Map<number, number>();
  for (const n of w.descent.radiation.nodes) {
    let score = 0;
    if (!seenNiches.has(n.niche)) { seenNiches.add(n.niche); score += 10; }
    for (const part of n.parts) if (!seenParts.has(part)) { seenParts.add(part); score += 4; }
    if (n.event && n.event.kind !== 'tune' && !seenEvents.has(n.event.kind)) { seenEvents.add(n.event.kind); score += 5; }
    if (n.id === w.descent.radiation.sapientId) score += 20;
    scores.set(n.generation, (scores.get(n.generation) ?? 0) + score);
  }
  const ecology = history.frames.filter(f => f.epoch === 'Ecological radiation');
  for (const f of [ecology[0], ecology.at(-1)]) if (f) keep.add(f.id);
  for (const [generation] of [...scores].filter(([, score]) => score > 0).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 12)) keep.add(`ecology:${generation}`);
  const first = new Set<string>();
  for (const f of history.frames) {
    if (f.gap) keep.add(f.id);
    if (f.epoch === 'Ecological radiation') continue;
    // The cascade is already replayed continuously; retain its first and final terrain states.
    const key = f.epoch;
    if (!first.has(key)) { first.add(key); keep.add(f.id); }
  }
  for (let i = 0; i < history.frames.length; i++) {
    const f = history.frames[i], next = history.frames[i + 1];
    if (f && (!next || next.epoch !== f.epoch)) keep.add(f.id);
  }
  // Fold quiet intervals into the following beat, never deleting their provenance.
  const frames: GenesisFrame[] = [], pending: string[] = [];
  for (const f of history.frames) {
    pending.push(...f.sourceIds);
    if (!keep.has(f.id)) continue;
    const generation = Number(f.id.split(':').at(-1));
    const nodes = w.descent.radiation.nodes.filter(n => n.generation === generation);
    const changes = [...new Set(nodes.flatMap(n => [n.niche, ...(n.event && n.event.kind !== 'tune' ? [n.event.note] : [])]))];
    frames.push({ ...f, sourceIds: [...new Set(pending)], ...(f.epoch === 'Ecological radiation' ? { detail: changes.join(' · ') } : {}) });
    pending.length = 0;
  }
  return { seed: history.seed, frames };
}

/** One real controversy's biography, not an invented sequence of historical eras. */
export function historicalOverture(w: NativeCivilization): GenesisFrame[] {
  const c = contestedCauses(detectAnomalies(w), w.people)[0];
  if (!c) return [];
  const ticks = new Map(w.episodes.map(e => [e.id, e.tick]));
  const name = (id: string) => w.people.find(p => p.id === id)?.name ?? w.sites.find(s => s.id === id)?.name ?? w.descent.lexicon.find(l => l.referent === id)?.form.units.join(' ') ?? id;
  const labels = { receipt: 'First recorded work', formation: 'An explanation takes hold', ritualization: 'The claim outlives a holder', contradiction: 'The work contradicts the claim', school_split: 'A rival explanation', qualification: 'Different ground, different result', normative_ruling: 'A recorded ruling', preserved_dissent: 'Dissent preserved', minority_revival: 'A reading returns' };
  return commentaryOf(c, w.people, id => ticks.get(id), name).map(e => ({
    id: `overture:${e.id}`, epoch: 'History of interpretation', label: labels[e.kind], detail: `Tick ${e.tick} · ${e.gloss}`,
    sourceIds: [...e.citedEntryIds, ...e.speakerIds], compositions: [], focus: 0,
  }));
}