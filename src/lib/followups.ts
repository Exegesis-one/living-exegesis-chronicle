// The next question is selected from the current evidence pointer or unfinished social move.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { ConversationMemory } from './dialogue';
import { cluesNow } from './clues';
import { legalEscalation } from './jurisdiction';
import { culturalAccount } from './cultural-apparatus';
import { scholarQuestion } from './scholar-speech';

export interface FollowUp { id: string; label: string; question: string; kind: 'deepen' | 'evidence' | 'origin' | 'repair' | 'action' | 'clue'; residentId?: string }
export function conversationOf(c: CharacterCard): ConversationMemory | undefined {
  return [...(c.recollections ?? [])].reverse().find(r => r.withId === 'player' && r.conversation)?.conversation;
}
export function followUps(s: AmnesiacState, c: CharacterCard, memory = conversationOf(c)): FollowUp[] {
  const out: FollowUp[] = [];
  const add = (id: string, label: string, question: string, kind: FollowUp['kind']) => out.push({ id, label, question, kind });
  if (memory?.presence) {
    const p = memory.presence;
    if (p.invitation && !p.accepted && p.allowed) {
      add('agree', 'Plan it together', 'What should we do next?', 'action');
      add('purpose', 'Explain your aim', 'I want to increase your supplies', 'action');
      add('free', 'No debt attached', 'Nothing in return', 'action');
    } else if (p.prompt === 'hand-or-company') {
      add('hand', 'Lend a hand', 'Could I help you?', 'action');
      add('company', 'Keep company', 'Just company', 'action');
    } else if (p.allowed && p.activity.working) {
      add('method', 'Ask about the work', 'How do you do your work?', 'deepen');
      add('next', 'Find a useful part', 'What should we do next?', 'action');
    }
    add('presence-reason', p.allowed ? 'Ask why' : 'Understand the refusal', 'Why?', 'deepen');
    add('leave', 'Leave it for now', 'Not now', 'action');
    return out.slice(0, 4);
  }
  const pending = memory?.social?.move;
  if (pending && pending.status !== 'withdrawn') {
    if (pending.status === 'offered' || pending.status === 'promised') {
      add('gift', 'Offer freely', 'Nothing in return', 'action');
      add('terms', 'Clarify the terms', 'What would you need before agreeing?', 'repair');
      add('withdraw', 'Withdraw the offer', 'Never mind, I am not offering it', 'action');
    } else if (pending.awaiting === 'source') {
      add('observed', 'Give a direct account', 'I saw it myself', 'evidence');
      add('limits', 'Admit uncertainty', 'I do not know; someone told me', 'evidence');
    } else {
      add('repair', 'Clarify your meaning', 'I meant what we were discussing', 'repair');
      add('reason', 'Ask for their grounds', 'Why?', 'deepen');
    }
    return out.slice(0, 4);
  }
  const a = memory?.attention;
  if (memory?.thread?.kind === 'cultural') {
    const exchange = memory.culturalExchange;
    if (exchange?.nodeId === memory.thread.id) {
      add('cultural-grounds', 'Ask for their grounds', 'Why?', 'deepen');
      add('cultural-source', 'Ask what they know', 'How do you know that?', 'evidence');
      add('cultural-reconsider', 'What could change?', 'What would change your mind?', 'repair');
      add('cultural-keep', 'What survives?', 'What do you still keep?', 'deepen');
      return out;
    }
    const j = s.scholarJudgments?.find(j => j.residentId === c.id && j.nodeId === memory.thread?.id);
    const account = j ? culturalAccount(s, c, j.nodeId) : undefined;
    if (j && account) add('share-reading', 'Put your reading to them', scholarQuestion(j, account.title), 'repair');
    add('cultural-origin', 'Ask where it came from', 'How did you learn this practice?', 'origin');
    add('cultural-register', 'Ask what it establishes', 'What kind of reason is this?', 'evidence');
    add('cultural-dissent', 'Ask who disagrees', 'Who disagrees?', 'deepen');
    return out.slice(0, 4);
  }
  if (a) {
    const step = a.trail[a.cursor];
    if (!a.exhausted && step?.nextId && a.trail.some(n => n.id === step.nextId && legalEscalation(a.layer, n.layer))) add('deeper', 'Follow the reason', 'Why?', 'deepen');
    add('evidence', 'Examine the evidence', 'How do you know that?', 'evidence');
    if (a.domain === 'work') add('teacher', 'Find the origin', 'Who taught you your work?', 'origin');
    if (step?.fromId) {
      const person = s.characters.find(x => x.id === step.fromId && x.diedAt === undefined);
      if (person) out.push({ id: 'witness', label: 'Speak to the source', question: `How do you know about ${a.object}?`, kind: 'origin', residentId: person.id });
    }
    if (a.suspended) add('repair', 'Return to the earlier thread', 'Go back to what I asked about', 'repair');
  } else if (memory?.thread?.kind === 'incident') {
    add('habit-why', 'Trace the habit', 'Why?', 'deepen');
    add('habit-evidence', 'Ask what they remember', 'How do you know?', 'evidence');
  }
  // A boundary is not permission to manufacture another explanation. Offer a fresh real clue.
  for (const clue of cluesNow(s, c, memory?.turns ?? 0)) {
    if (out.length >= 4) break;
    const question = clue.stem + (clue.endings[0] ?? '?');
    if (question === memory?.asked || (a?.domain === 'event' && clue.id === `event:${a.entityId}`)) continue;
    out.push({ id: `clue:${clue.id}`, label: clue.label, question, kind: 'clue' });
  }
  return out.slice(0, 4);
}