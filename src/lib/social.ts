import { hash, motifs, type Motif } from './library';
import type { Citation } from './amnesiac';

export type MotifVector = Partial<Record<Motif, number>>;
export interface ResidentQuestion {
  id: string;
  askerId: string;
  targetId: string;
  targetResidentId: string;
  targetKind: 'resident' | 'building';
  text: string;
  claimFragment: string;
  motifs: Motif[];
  citation: Citation;
  createdTick: number;
}
export const MAX_RESIDENT_QUESTIONS = 2;
export const ATLAS_QUESTION_STEPS = 4;

/** One increment per detected category per generated text, not per keyword. */
export function addMotifs(vector: MotifVector = {}, found: readonly Motif[]): MotifVector {
  const next = { ...vector };
  for (const motif of new Set(found)) next[motif] = (next[motif] ?? 0) + 1;
  return next;
}

export function retainQuestion(questions: readonly ResidentQuestion[], question: ResidentQuestion) {
  return [...questions, question].sort((a, b) => a.createdTick - b.createdTick).slice(-MAX_RESIDENT_QUESTIONS);
}

export interface SocialTarget { id: string; residentId: string; kind: 'resident' | 'building'; name: string; x: number; y: number }
export function nearestSocialTarget(origin: { x: number; y: number }, askerId: string, targets: readonly SocialTarget[]) {
  return targets.filter(t => t.residentId !== askerId).sort((a, b) =>
    Math.hypot(a.x - origin.x, a.y - origin.y) - Math.hypot(b.x - origin.x, b.y - origin.y)
    || a.id.localeCompare(b.id))[0];
}

/** A question is an interpretation, not an established fact about its target. */
export function makeQuestion(askerId: string, target: SocialTarget, citation: Citation, tick: number): ResidentQuestion | null {
  const found = motifs(citation.text);
  if (!found.length) return null;
  const theme = found[hash(citation.text + tick) % found.length] ?? found[0];
  if (!theme) return null;
  const claims: Record<Motif, string[]> = {
    water: ['Who is allowed to draw water here when the basins run low?', 'Why should the first catch belong to the keeper rather than the fisher?', 'Who takes responsibility when the current carries a neighbour away?'],
    power: ['Who gave the keeper the right to decide for the neighbours?', 'Why must a promise made by one household bind the others?', 'Who may challenge a ruling without losing a place at the table?'],
    faith: ['Why is a light kept burning for someone who may never return?', 'Who decides which promises are sacred and which can be broken?', 'Must a stranger share the prayers before sharing the meal?'],
    memory: ['Who remembers the person whose tools are still being used?', 'Why is one account of the past repeated while another is kept quiet?', 'Who will keep the names of neighbours after their households are gone?'],
  };
  const claimFragment = citation.text.split(/[;:—]/)[0]?.trim().slice(0, 180) ?? citation.text.slice(0, 180);
  const concern = claims[theme][hash(claimFragment + target.id) % claims[theme].length] ?? claims[theme][0] ?? '';
  const text = `${target.kind === 'building' ? `At ${target.name}` : `Concerning ${target.name}`}: ${concern}`;
  return { id: `question-${tick}`, askerId, targetId: target.id, targetResidentId: target.residentId,
    targetKind: target.kind, text, claimFragment, motifs: found, citation: { ...citation, note: text }, createdTick: tick };
}