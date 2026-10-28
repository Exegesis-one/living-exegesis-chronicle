// Attention precedes intent: resolve the object and question under examination, then query
// evidence. An explanatory edge exists only when its source supplies one; depth is not a ladder.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { ConversationMemory } from './dialogue';
import { ownedItems } from './inventory';
import { workMethod } from './work-method';
import { nicheOf } from './niche';
import { tradeKit } from './resident-items';
import { biographyOf } from './biography';
import { webOf } from './belief-web';
import { explainEvent } from './world-facts';

export type Inquiry = 'method' | 'cause' | 'origin' | 'ownership' | 'location' | 'evidence' | 'meaning';
export type ExplanatoryLayer = 'material' | 'personal' | 'customary' | 'institutional' | 'mythic';
export type Certainty = 'observed' | 'remembered' | 'reported' | 'interpretation' | 'unknown';
export interface ExplanationStep {
  id: string; claim: string; ground?: string | undefined; nextId?: string | undefined; layer: ExplanatoryLayer;
  certainty: Certainty; cite?: string | undefined; eventId?: string | undefined; fromId?: string | undefined;
}
export interface ConversationContext {
  subject: string; object: string; entityId?: string | undefined; domain: 'work' | 'item' | 'event' | 'belief' | 'case';
  inquiry: Inquiry; depth: number; layer: ExplanatoryLayer; certainty: Certainty;
  trail: ExplanationStep[]; cursor: number; exhausted?: boolean | undefined; question: string;
  /** Previous subject can be restored by a repair; bounded and without nested history. */
  suspended?: Omit<ConversationContext, 'suspended'> | undefined;
}
export interface ContextAnswer { body: string; context: ConversationContext; step?: ExplanationStep | undefined; intent: string }
const normal = (t: string) => t.toLowerCase().replace(/[’‘]/g, "'").replace(/[?.!]+$/, '').trim();
const tradeOf = (c: CharacterCard) => ([...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
const upper = (t: string) => t.replace(/^./, x => x.toUpperCase());
const sentence = (t: string) => `${upper(t.replace(/[.!]+$/, ''))}.`;
export const shortPress = (text: string) => /^(why|why is that|why that way|why do you say that|how so|how come|what makes you say that|what is your reason|and why|then why|what about that)$/.test(normal(text));
export function inquiryOf(text: string, prior?: Inquiry): Inquiry {
  const t = normal(text);
  if (/\b(proof|evidence|prove|how do you know|did you see|were you there)\b/.test(t)) return 'evidence';
  if (/\b(who taught|who told|where did you learn|learn.*from|origin|first.*use|why.*teacher)\b/.test(t)) return 'origin';
  if (/^(where|where's)\b/.test(t)) return 'location';
  if (/\b(own|owns|owner|belong|have|carry)\b/.test(t) && !/\bwhy\b/.test(t)) return 'ownership';
  if (shortPress(t)) return prior ?? 'cause';
  if (/\b(work|use|make|tool|method|material|bone|iron|hemp|vital|essential|fail|wrong|test|compare)\b/.test(t)) return 'method';
  if (/^(why|what caused|how come|how did)\b/.test(t)) return 'cause';
  return prior ?? 'meaning';
}
function makeContext(subject: string, object: string, domain: ConversationContext['domain'], inquiry: Inquiry, question: string, trail: ExplanationStep[], prior?: ConversationContext, entityId?: string): ConversationContext {
  const first = trail[0];
  const { suspended: _discard, ...old } = prior ?? {} as ConversationContext;
  return { subject, object, domain, inquiry, question, entityId, depth: 0, cursor: 0,
    layer: first?.layer ?? 'material', certainty: first?.certainty ?? 'unknown', trail,
    ...(prior && (prior.object !== object || prior.inquiry !== inquiry) ? { suspended: old } : prior?.suspended ? { suspended: prior.suspended } : {}) };
}
function sayStep(context: ConversationContext, step: ExplanationStep, body?: string): ContextAnswer {
  return { body: body ?? `${sentence(step.claim)}${step.ground ? ` ${sentence(step.ground)}` : ''}`, intent: 'inquiry', step,
    context: { ...context, layer: step.layer, certainty: step.certainty, exhausted: false } };
}
function boundary(context: ConversationContext): ContextAnswer {
  const step = context.trail[context.cursor];
  const object = context.domain === 'work' ? `this part of my ${context.subject}'s work` : context.domain === 'case' ? 'this claim' : context.object;
  const body = step?.certainty === 'reported' || context.inquiry === 'origin'
    ? `That is where my account of ${object} ends. I know what was handed to me, but not the reason behind it.`
    : `I cannot take the explanation of ${object} further. What I have told you is the limit of my evidence; I would rather leave the rest open.`;
  return { body, intent: 'inquiry-boundary', step, context: { ...context, exhausted: true, certainty: 'unknown' } };
}

function workTrail(s: AmnesiacState, c: CharacterCard, object: string, inquiry: Inquiry): ExplanationStep[] {
  const trade = tradeOf(c), method = workMethod(trade), kit = nicheOf(trade)?.kit ?? tradeKit(trade);
  if (inquiry === 'origin') {
    const moment = biographyOf(s, c).archive.find(e => e.kind === 'apprenticeship');
    return moment ? [{ id: `apprenticeship:${c.id}`, claim: moment.text.replace(/^Learned/, 'I learned'),
      layer: 'personal', certainty: 'remembered' }] : [];
  }
  // Material explanations never manufacture properties of a named tool. No tool-specific
  // process in the model means a limit, not a definition or an invented teacher's rationale.
  const tool = object !== trade && object !== 'the work';
  const process: ExplanationStep[] = [
    { id: 'work:action', claim: tool ? `In my ${trade}'s work, I use ${object}; the method is to ${method.action}` : `I ${method.action}. I use ${kit}`,
      ground: `The work depends on ${method.condition}`, nextId: 'work:failure', layer: 'material', certainty: 'interpretation' },
    { id: 'work:failure', claim: `The reason that condition matters is that ${method.failure}`, nextId: 'work:test', layer: 'material', certainty: 'interpretation' },
    { id: 'work:test', claim: `I would ${method.test}`, ground: 'That is a way to check my explanation, not proof that we have done the trial', layer: 'material', certainty: 'interpretation' },
  ];
  return process;
}

/** Resolve context and answer only within it. Undefined leaves an explicit new social move to
 * the ordinary planner. Short presses, pronouns and repairs cannot search an unrelated domain. */
export function contextualAnswer(s: AmnesiacState, c: CharacterCard, text: string, prior?: ConversationMemory): ContextAnswer | undefined {
  const t = normal(text), previous = prior?.attention;
  // A bodily incident is already an exact evidence pointer; its planner owns follow-ups.
  if (prior?.thread?.kind === 'incident' && /^(why|who taught|how do you know|when|how old|does that|what would change)\b/.test(t)) return undefined;
  if (!t || /^(hello|hi|bye|goodbye|thanks|thank you|sorry)\b/.test(t)) return undefined;
  const repair = /^(no[ ,]*)?(i meant|i asked about|i was asking about|not what i asked|that's not what i|you didn't answer|go back to)\b/.test(t);
  const direct = /^(why|how|what|who|where|which|tell me|teach me|do you|have you|can you|does|is|are|prove)\b/.test(t);
  if (!direct && !repair) return undefined;
  // Hypothetical demonstrations, offers and permission are acts, not requests for more lore.
  if (/\b(what if|suppose|imagine|can i|may i|will you|would you|do you want|could i)\b/.test(t)) return undefined;
  const trade = tradeOf(c), kit = nicheOf(trade)?.kit ?? tradeKit(trade);
  const own = ownedItems(s, { kind: 'character', id: c.id });
  const explicitItem = own.find(i => i.name.toLowerCase().split(/[^a-z]+/).filter(w => w.length > 3).some(w => new RegExp(`\\b${w}\\b`).test(t)));
  const kitWords = kit.toLowerCase().split(/[^a-z]+/).filter(w => w.length > 3);
  const toolMention = /\b(tool|tools|needle|hammer|pan|pans|net|loom)\b/.test(t) && kitWords.some(w => new RegExp(`\\b${w}\\b`).test(t));
  const workMention = /\b(your (work|craft|tools|trade)|the work|vital to|essential to|how do you (work|make)|teach me about your)\b/.test(t) || t.includes(trade);
  const anaphor = /\b(it|that|this|those|them|that tool|that way|your teacher)\b/.test(t) || shortPress(t);
  const newEvent = /\b(flood|blight|wreck|raid|harvest|ruling|founding)\b/.test(t) && previous?.domain !== 'event';
  const relates = !newEvent && !!previous && (anaphor || repair || t.includes(previous.object.toLowerCase()) || t.includes(previous.subject.toLowerCase()));
  // Definitions are a deliberate lexical inquiry, never an accidental short follow-up.
  if (/\b(define|definition|what does .* mean|meaning of the word)\b/.test(t)) return undefined;
  if (repair && previous && !workMention && !explicitItem && !toolMention) {
    const restored = previous.suspended ?? previous;
    return { ...sayStep(restored, restored.trail[restored.cursor] ?? { id: 'unknown', claim: `I have no further account of ${restored.object}`, layer: restored.layer, certainty: 'unknown' }), body: `I misheard you. We were discussing ${restored.object}. ${restored.trail[restored.cursor]?.claim ?? 'Which part should we examine?'}` };
  }
  const inquiry = inquiryOf(t, relates ? previous?.inquiry : undefined);
  if (relates && previous?.domain === 'work' && previous.inquiry === inquiry && (/^why\b/.test(t) || shortPress(t))) {
    const current = previous.trail[previous.cursor];
    const nextIndex = current?.nextId ? previous.trail.findIndex(n => n.id === current.nextId) : -1;
    const next = previous.trail[nextIndex];
    return next && !previous.exhausted ? sayStep({ ...previous, question: text, cursor: nextIndex, depth: previous.depth + 1 }, next) : boundary(previous);
  }
  if ((workMention || toolMention || explicitItem) && !['method', 'origin', 'meaning'].includes(inquiry) && !shortPress(t)) return undefined;
  if (workMention || toolMention || (explicitItem && inquiry === 'method') || (relates && previous?.domain === 'work' && !shortPress(t) && inquiry === 'origin')) {
    const object = explicitItem?.name ?? (toolMention ? kit : relates && previous?.domain === 'work' ? previous.object : trade);
    const trail = workTrail(s, c, object, inquiry);
    const context = makeContext(trade, object, 'work', inquiry, text, trail, previous, explicitItem?.id);
    const first = trail[0];
    return first ? sayStep(context, first) : boundary(context);
  }
  if (relates && previous && (anaphor || inquiry === 'evidence')) {
    const context = { ...previous, question: text };
    const current = previous.trail[previous.cursor];
    if (inquiry === 'evidence' && !shortPress(t)) {
      const line = current?.certainty === 'observed' ? `I can point to ${previous.object} here; that is the observation behind the answer.`
        : current?.certainty === 'remembered' ? 'That is my recollection, not an independent record of what my teacher intended.'
        : current?.certainty === 'reported' ? 'That is a surviving account, not something I witnessed myself.'
        : current?.ground ? `My ground is this: ${current.ground}. That does not make every further explanation true.` : 'I have no independent evidence for a further reason.';
      return { body: line, context: { ...context, inquiry }, step: current, intent: 'inquiry-evidence' };
    }
    if (shortPress(t) || /^why\b/.test(t)) {
      // A new why follows precisely one actual edge. No edge means no more knowledge.
      const nextIndex = current?.nextId ? previous.trail.findIndex(n => n.id === current.nextId) : -1;
      if (previous.exhausted || nextIndex < 0) return boundary(context);
      const next = previous.trail[nextIndex];
      if (!next) return boundary(context);
      return sayStep({ ...context, cursor: nextIndex, depth: previous.depth + 1 }, next);
    }
    if (previous.domain === 'event' && inquiry === 'origin') return { body: 'I cannot name the first teller unless the account records one.', context: { ...context, inquiry, certainty: 'unknown' }, intent: 'inquiry-boundary' };
  }
  // A why naming a real event may open a new subject. The event matcher must establish a
  // lexical hit; neither "why bone?" nor "why?" can select year one by locality alone.
  const event = !!s.places && !!s.world && !shortPress(t) && /^(why|what caused|how come)/.test(t) ? explainEvent(s, c, text) : undefined;
  if (event) {
    const causal: ExplanationStep = { id: `event:${event.event.id}`, claim: event.cause, layer: 'material', certainty: event.distance === 'witnessed' ? 'observed' : 'reported', cite: event.event.citation.cite, eventId: event.event.id };
    const interpretation: ExplanationStep = { id: `reading:${event.event.id}`, claim: event.reason, layer: 'personal', certainty: 'interpretation', cite: event.cite, eventId: event.event.id };
    // Only a recorded ground or dependency permits a further step.
    const trail = [interpretation, ...(event.ground ? [{ id: `ground:${event.event.id}`, claim: event.ground, layer: 'personal' as const, certainty: 'interpretation' as const, cite: event.cite }] : [])];
    if (event.ground) interpretation.nextId = `ground:${event.event.id}`;
    const context = makeContext(event.event.text, `the ${event.event.kind} of year ${event.event.year}`, 'event', 'cause', text, trail, previous, event.event.id);
    return { ...sayStep(context, interpretation, `${sentence(causal.claim)} ${event.distance === 'witnessed' ? 'I witnessed that event.' : 'That is the surviving account, not my own eyewitness testimony.'} ${sentence(`My reading is that ${interpretation.claim}`)}`), intent: 'reasoned' };
  }
  if (shortPress(t) && !previous && prior?.fact) {
    return boundary(makeContext(prior.fact.topic, prior.fact.claim, 'belief', 'cause', text, [], undefined));
  }
  return undefined;
}

/** Adopt an answered fact as the subject for the next turn. Do not invent explanatory edges:
 * only exact belief dependencies are traversable; inventory/location claims terminate. */
export function attentionFromFact(s: AmnesiacState, c: CharacterCard, asked: string, fact: NonNullable<ConversationMemory['fact']>, previous?: ConversationContext): ConversationContext {
  const node = webOf(s, c).nodes.find(n => n.claim === fact.claim || n.id === fact.personId);
  const step: ExplanationStep = { id: node?.id ?? `fact:${fact.topic}`, claim: fact.claim,
    ground: node?.ground.text, layer: fact.topic === 'belief' || fact.topic === 'memory' ? 'personal' : 'material',
    certainty: fact.source === 'observed' ? 'observed' : fact.source === 'remembered' ? 'remembered' : fact.source === 'heard' ? 'reported' : 'interpretation', cite: fact.cite };
  const trail = [step];
  if (node) {
    const nodes = webOf(s, c).nodes;
    let current = node;
    const visited = new Set([node.id]);
    while (trail.length < 8) {
      const next = nodes.find(n => current.dependsOn.includes(n.id) && n.layer !== 'core' && !visited.has(n.id));
      if (!next) break;
      const last = trail.at(-1);
      if (last) last.nextId = next.id;
      trail.push({ id: next.id, claim: next.claim, ground: next.ground.text, layer: next.ground.kind === 'heritage' ? 'customary' : 'personal', certainty: 'interpretation', cite: next.ground.cite, fromId: next.ground.fromId });
      visited.add(next.id); current = next;
    }
  }
  return makeContext(fact.topic, fact.claim, fact.topic === 'belief' ? 'belief' : 'item', inquiryOf(asked), asked, trail, previous);
}