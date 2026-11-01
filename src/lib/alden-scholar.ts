import { ALDEN_NODES, advanceEncounter, beginEncounter, speakerOf, speechParts, type EncounterState } from './alden-encounter';

export interface AldenPassage {
  id: string;
  nodeId: string;
  turn: number;
  quote: string;
  topics: readonly string[];
  stimulus?: string | undefined;
  observer: 'Alden';
  context: 'At the edge of the quarry, before the day’s work';
}
export interface DiscoveredTopic { id: string; sourceId: string }
interface Frame { attention: EncounterState; passage: AldenPassage }
export interface ScholarEncounter {
  frames: readonly Frame[];
  discovered: readonly DiscoveredTopic[];
  records: readonly AldenPassage[];
  serial: number;
}

function passageOf(attention: EncounterState, serial: number): AldenPassage {
  const voice = speakerOf(attention);
  const parts = speechParts(voice.words);
  return {
    id: `alden-passage-${serial}`, nodeId: voice.id, turn: attention.turn,
    quote: parts.map(p => p.text).join(''),
    topics: [...new Set([voice.id, ...parts.flatMap(p => p.target ? [p.target] : [])])],
    stimulus: attention.touched, observer: 'Alden',
    context: 'At the edge of the quarry, before the day’s work',
  };
}
function discover(existing: readonly DiscoveredTopic[], passage: AldenPassage): readonly DiscoveredTopic[] {
  const known = new Set(existing.map(t => t.id));
  return [...existing, ...passage.topics.filter(id => !known.has(id)).map(id => ({ id, sourceId: passage.id }))];
}
export function beginScholarEncounter(): ScholarEncounter {
  const attention = beginEncounter();
  const passage = passageOf(attention, 0);
  return { frames: [{ attention, passage }], discovered: discover([], passage), records: [], serial: 0 };
}
export function currentFrame(session: ScholarEncounter): Frame {
  const frame = session.frames.at(-1);
  if (!frame) throw new Error('The Scholar encounter needs an opening frame.');
  return frame;
}
/** Re-anchoring stimulates the same cascade; discovery grants no hidden biography. */
export function touchScholarTopic(session: ScholarEncounter, id: string): ScholarEncounter {
  if (!session.discovered.some(t => t.id === id)) return session;
  const attention = advanceEncounter(currentFrame(session).attention, id);
  const serial = session.serial + 1;
  const passage = passageOf(attention, serial);
  return { ...session, serial, frames: [...session.frames, { attention, passage }], discovered: discover(session.discovered, passage) };
}
/** Back restores the exact scene, not the Scholar's already acquired notes. */
export function stepBackScholar(session: ScholarEncounter): ScholarEncounter {
  return session.frames.length < 2 ? session : { ...session, frames: session.frames.slice(0, -1) };
}
export function recordScholarPassage(session: ScholarEncounter): ScholarEncounter {
  const passage = currentFrame(session).passage;
  if (session.records.some(r => r.nodeId === passage.nodeId && r.quote === passage.quote)) return session;
  return { ...session, records: [...session.records, passage] };
}
/** An editorial index of collected assertions, never an independent event ledger. */
export function chronicleOf(session: ScholarEncounter) {
  return {
    title: 'At the quarry: Alden’s account',
    author: 'Scholar' as const,
    status: 'Uncorroborated testimony' as const,
    entries: session.records.map((source, i) => ({ number: i + 1, subject: ALDEN_NODES.find(n => n.id === source.nodeId)?.label ?? source.nodeId, source })),
  };
}