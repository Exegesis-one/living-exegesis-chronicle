// A reading becomes a conversational move, never an instruction to rewrite a culture.
import { characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import { culturalAccount, type CulturalAccount, type ScholarJudgment } from './cultural-apparatus';
import { adoptedReplicators } from './replicators';
import { capacitiesOf } from './niche';
import { kinAge } from './kinship';
import { chronicleYear } from './amnesiac';
import { ledgerOf } from './events';

export interface CulturalExchange {
  readonly judgmentId: string; readonly nodeId: string; readonly move: ScholarJudgment['move'];
  readonly note: string; readonly judgmentTick: number;
  readonly response: 'resist' | 'reconsider' | 'retain' | 'uncertain';
  readonly knowledge: CulturalAccount['knowledge'];
}
export function scholarQuestion(j: ScholarJudgment, title: string): string {
  const proposal = { excavate: 'trace its earlier meaning', restore: 'restore its earlier meaning', dissolve: 'stop treating it as a reason', cultivate: 'keep its pattern open to new uses', suspend: 'leave its origin uncertain' }[j.move];
  return `My reading of “${title}” is to ${proposal}.${j.note ? ` ${j.note}` : ''} What do you think?`;
}
function knowledgeVoice(s: AmnesiacState, c: CharacterCard, a: CulturalAccount): string {
  const sourceId = c.cultural?.positions[a.nodeId]?.fromId;
  const source = sourceId ? s.characters.find(p => p.id === sourceId) : undefined;
  const event = a.trace.flatMap(t => t.eventId ? ledgerOf(s).filter(e => e.id === t.eventId) : []).at(-1);
  const year = chronicleYear(s.world?.ticks ?? 0);
  const witnessed = !!event?.witnesses?.includes(c.id) && kinAge(c, s) - (year - (event?.year ?? year)) >= 8;
  if (a.knowledge === 'remembered' && witnessed) return 'I was there. What happened and what we made of it are not the same thing.';
  const receipt = c.cultural?.positions[a.nodeId];
  const received = !!receipt && receipt.tick <= (s.world?.ticks ?? 0) && (source?.diedAt === undefined || receipt.tick < source.diedAt)
    && (c.kin?.bornYear === undefined || c.kin.bornYear <= chronicleYear(receipt.tick));
  if (a.knowledge === 'reported' && source && received) return `${characterName(source, 0)} passed this version to me. I did not see its beginning myself.`;
  if (a.knowledge === 'own-practice') return 'This is the version I have used myself. That tells me about the work, not every claim made for it.';
  const age = kinAge(c, s);
  return age < 18 ? 'I know how it goes. Nobody has given me a reason I can follow.' : age >= 60 ? 'I have kept it a long time. That does not mean I remember how it began.' : 'I keep the form, but I cannot tell you why it began.';
}
function stake(a: CulturalAccount): string {
  switch (a.utterance.intent) {
    case 'causal': return 'Show me what changes when we use it. An old explanation is not a working test.';
    case 'covenant': return 'Who agreed to be bound? A remembered settlement is not permission to bind everyone.';
    case 'civic': return 'What happens to the people who still take part, and to those left out?';
    case 'mythic': return 'An account can keep us connected without proving how the world began.';
    case 'elegiac': return 'A missing explanation is not a reason to stop remembering the loss.';
    case 'exchange': return 'What was actually offered and received? A saying cannot stand in for consent.';
  }
}
/** Exact prompts select exact holdings; deictic proposals require an already open cultural thread. */
export function scholarReply(s: AmnesiacState, c: CharacterCard, asked: string, previousNodeId?: string, previous?: CulturalExchange): { body: string; exchange: CulturalExchange } | undefined {
  if (c.diedAt !== undefined) return undefined;
  const q = asked.trim();
  const held = adoptedReplicators(s, c);
  const candidates = (s.scholarJudgments ?? []).filter(j => j.residentId === c.id && held.some(n => n.id === j.nodeId));
  let judgment = candidates.find(j => {
    const a = culturalAccount(s, c, j.nodeId);
    return a && q === scholarQuestion(j, a.title);
  });
  const follow = !!previous && previous.nodeId === previousNodeId && /^(?:why|how do you know(?: that)?|what would change your mind|what do you still keep|who passed (?:it|this) to you|can we leave (?:it|this) uncertain)[?!.]*$/i.test(q);
  if (!judgment && previousNodeId && /^(?:what do you think of my reading|do you agree with my reading)[?!.]*$/i.test(q)) judgment = candidates.find(j => j.nodeId === previousNodeId);
  if (!judgment && !follow) return undefined;
  const nodeId = judgment?.nodeId ?? previous?.nodeId;
  const a = nodeId ? culturalAccount(s, c, nodeId) : undefined;
  if (!a) return undefined;
  if (follow && !judgment && previous) {
    const body = /^how do you know|^who passed/i.test(q) ? knowledgeVoice(s, c, a)
      : /^what would/i.test(q) ? `${stake(a)} I would need grounds for that question, not just your confidence.`
      : /^what do you still/i.test(q) ? `${a.title} ${stake(a)}`
      : /^can we/i.test(q) ? `Yes. We can leave the beginning uncertain without pretending the form has no present life. ${stake(a)}`
      : `${stake(a)} ${knowledgeVoice(s, c, a)}`;
    return { body, exchange: previous };
  }
  if (!judgment) return undefined;
  const k = capacitiesOf(c), adoption = c.cultural?.positions[nodeId ?? '']?.adoption ?? 0;
  const receptive = k.plasticity > 0 && (c.bonds?.['player'] ?? 0) >= 0;
  // No popularity, seniority, or Scholar action supplies a missing warrant.
  const response: CulturalExchange['response'] = judgment.move === 'suspend' ? 'uncertain'
    : judgment.move === 'dissolve' && (!a.utterance.participatesInReasoning || adoption >= 0.7) ? 'retain'
    : receptive && (judgment.move === 'cultivate' || judgment.move === 'excavate' || (judgment.move === 'restore' && a.knowledge !== 'unknown' && a.knowledge !== 'form-only')) ? 'reconsider' : 'resist';
  const opening = response === 'uncertain' ? 'I do not know either. Let us not force an answer.'
    : response === 'retain' ? 'I can keep it without claiming the old story is true. Your reading does not decide what I must give up.'
    : response === 'reconsider' ? 'I had not separated those things before. I can consider that reading; I am not saying it is proven.'
    : judgment.move === 'restore' ? 'No. Finding an earlier meaning does not make it the only meaning we can live with.'
    : 'No. I am not persuaded yet. A new reading must answer to more than itself.';
  const exchange: CulturalExchange = { judgmentId: judgment.id, nodeId: a.nodeId, move: judgment.move, note: judgment.note, judgmentTick: judgment.tick, response, knowledge: a.knowledge };
  return { body: `${opening} ${knowledgeVoice(s, c, a)} ${stake(a)}`, exchange };
}