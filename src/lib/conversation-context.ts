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
import { bodilyReply } from './bodily-beliefs';
import { activityOf } from './pastime';
import { ledgerOf } from './events';
import { eventAccount } from './world-facts';
import { jurisdictionOf, legalEscalation, normalizeInquiry, type Jurisdiction } from './jurisdiction';
import { presenceMove } from './situated-conversation';
import { incidentsOf } from './upbringing';
import { dictionaryEntry } from './dictionary';
import { rationalizePractice, SCHEMA_LABEL } from './schemas';
import { heldFolkExplanation } from './attentional-learning';
import { adoptedReplicators, renderReplicator } from './replicators';

export type Inquiry = 'method' | 'cause' | 'origin' | 'ownership' | 'location' | 'evidence' | 'meaning';
export type ExplanatoryLayer = 'material' | 'personal' | 'customary' | 'institutional' | 'mythic';
export type Certainty = 'observed' | 'remembered' | 'reported' | 'interpretation' | 'unknown';
export interface ExplanationStep {
  id: string; claim: string; ground?: string | undefined; nextId?: string | undefined; layer: ExplanatoryLayer;
  certainty: Certainty; cite?: string | undefined; eventId?: string | undefined; fromId?: string | undefined;
}
export interface ConversationContext {
  subject: string; object: string; entityId?: string | undefined; domain: 'work' | 'item' | 'event' | 'belief' | 'case' | 'personal' | 'discourse';
  scope?: Jurisdiction | undefined;
  inquiry: Inquiry; depth: number; layer: ExplanatoryLayer; certainty: Certainty;
  trail: ExplanationStep[]; cursor: number; exhausted?: boolean | undefined; question: string;
  /** Previous subject can be restored by a repair; bounded and without nested history. */
  suspended?: Omit<ConversationContext, 'suspended'> | undefined;
}
export interface ContextAnswer { body: string; context: ConversationContext; step?: ExplanationStep | undefined; intent: string; incidentId?: string | undefined }
const normal = (t: string) => t.toLowerCase().replace(/[’‘]/g, "'").replace(/[?.!]+$/, '').trim();
const tradeOf = (c: CharacterCard) => ([...c.entries].reverse().find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase();
const upper = (t: string) => t.replace(/^./, x => x.toUpperCase());
const sentence = (t: string) => `${upper(t.replace(/[.!]+$/, ''))}.`;
export const shortPress = (text: string) => /^(why|why is that|why that way|why do you say that|how so|how come|what makes you say that|what is your reason|and why|then why|what about that)$/.test(normal(text));
export function inquiryOf(text: string, prior?: Inquiry): Inquiry {
  const t = normal(text);
  if (/\b(proof|evidence|prove|how do you know|did you see|were you there)\b/.test(t)) return 'evidence';
  if (/\b(who taught|who told|where did you learn|learn.*from|origin|first.*use|why.*teacher|come to be here|come to have|come by|where did .* come from|where .* get|who gave you|who made)\b/.test(t)) return 'origin';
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
  return { subject, object, domain, inquiry, question, entityId, depth: 0, cursor: 0, scope: domain === 'work' ? 'LaborCopresenceScope' : domain === 'event' || domain === 'case' ? 'HistoricalCivicScope' : domain === 'personal' ? 'PersonalTraitScope' : domain === 'discourse' ? 'DiscourseEpistemicScope' : undefined,
    layer: first?.layer ?? 'material', certainty: first?.certainty ?? 'unknown', trail,
    ...(prior && (prior.object !== object || prior.inquiry !== inquiry) ? { suspended: old } : prior?.suspended ? { suspended: prior.suspended } : {}) };
}
function sayStep(context: ConversationContext, step: ExplanationStep, body?: string): ContextAnswer {
  return { body: body ?? `${sentence(step.claim)}${step.ground ? ` ${sentence(step.ground)}` : ''}`, intent: 'inquiry', step,
    context: { ...context, layer: step.layer, certainty: step.certainty, exhausted: false } };
}
function nextStep(context: ConversationContext, question: string): ContextAnswer {
  const current = context.trail[context.cursor];
  const index = current?.nextId ? context.trail.findIndex(n => n.id === current.nextId) : -1;
  const next = context.trail[index];
  // Keep the original question in saved field notes; a bare press is not a usable lead.
  if (context.exhausted || !next || !legalEscalation(context.layer, next.layer)) return boundary(context);
  return sayStep({ ...context, cursor: index, depth: context.depth + 1 }, next);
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
  const kept = adoptedReplicators(s, c).find(n => n.domain === 'technique' && n.payload.trade === trade);
  if (inquiry === 'origin') {
    const fromId = kept ? c.cultural?.positions[kept.id]?.fromId : undefined;
    const source = s.characters.find(p => p.id === fromId);
    if (kept && source) return [{ id: kept.id, claim: `I received this working method from ${source.entries.filter(e => e.field === 'Name').at(-1)?.value ?? 'a neighbour'}: ${renderReplicator(s, kept)}`, layer: 'personal', certainty: 'reported', fromId: source.id }];
    const moment = biographyOf(s, c).archive.find(e => e.kind === 'apprenticeship');
    return moment ? [{ id: `apprenticeship:${c.id}`, claim: moment.text.replace(/^Learned/, 'I learned'),
      layer: 'personal', certainty: 'remembered' }] : [];
  }
  // Material explanations never manufacture properties of a named tool. No tool-specific
  // process in the model means a limit, not a definition or an invented teacher's rationale.
  const tool = object !== trade && object !== 'the work';
  const process: ExplanationStep[] = [
    { id: 'work:action', claim: tool ? `In my ${trade}'s work, I use ${object}; the method is to ${method.action}` : kept ? `${renderReplicator(s, kept)} I use ${kit}` : `I ${method.action}. I use ${kit}`,
      ground: `The work depends on ${method.condition}`, nextId: 'work:failure', layer: 'material', certainty: 'interpretation' },
    { id: 'work:failure', claim: `The reason that condition matters is that ${method.failure}`, nextId: 'work:test', layer: 'material', certainty: 'interpretation' },
    { id: 'work:test', claim: kept?.domain === 'technique' && !kept.payload.steps.includes('test') ? `The version I keep leaves the final test aside. To check it independently, I would ${method.test}` : `I would ${method.test}`, ground: 'That is a way to check my explanation, not proof that we have done the trial', layer: 'material', certainty: 'interpretation' },
  ];
  return process;
}

/** Residents explain words from their own work, place and the sentence they spoke — never by
 * reciting a dictionary. A gloss of a gloss is refused: people do not lecture on words. */
export function situatedGloss(s: AmnesiacState, c: CharacterCard, word: string, prior: ConversationMemory | undefined, sense?: string, reason?: string): string {
  const w = word.toLowerCase();
  if (reason) return `When I said ${word}, I meant it because ${reason.replace(/\.$/, '').replace(/^./, x => x.toLowerCase())}.`;
  if (prior?.attention?.inquiry === 'meaning' && prior.attention.domain === 'discourse')
    return `I don't hold lectures on words. You know what ${/^[aeiou]/.test(w) ? 'an' : 'a'} ${word} is as well as I do — ask me about something I've seen.`;
  const trade = tradeOf(c), method = workMethod(trade), kit = (nicheOf(trade)?.kit ?? tradeKit(trade)).toLowerCase();
  if (kit.includes(w) || method.action.toLowerCase().includes(w) || method.condition.toLowerCase().includes(w))
    return `It's part of my day as a ${trade}. When I ${method.action}, that's what I mean by ${word} — the thing in my hands, not the word in a book.`;
  const place = s.places.find(p => p.name.toLowerCase().includes(w) && prior?.reply.includes(p.name));
  if (place) return `It's in the name of ${place.name}, that's all. Whoever named the place saw one, maybe; I never have, not here.`;
  const sentence = prior?.reply.split(/(?<=[.!?])\s+/).find(x => x.toLowerCase().includes(w))?.trim();
  const plain = sense?.split(/[;:.]/)[0]?.trim().replace(/^(an?|the)\s+/i, '').toLowerCase();
  if (sentence && plain) return `Just ${/^[aeiou]/.test(plain) ? 'an' : 'a'} ${plain}, the ordinary sort. I only meant what I said: “${sentence.replace(/[.!?]$/, '')}.”`;
  if (plain) return `The ordinary thing — ${plain}. Nothing more to it than you'd see for yourself.`;
  return `I can't put ${word} plainer than I said it. That phrase alone doesn't carry a reason or a history.`;
}

/** Resolve context and answer only within it. Undefined leaves an explicit new social move to
 * the ordinary planner. Short presses, pronouns and repairs cannot search an unrelated domain. */
export function contextualAnswer(s: AmnesiacState, c: CharacterCard, text: string, prior?: ConversationMemory): ContextAnswer | undefined {
  const t = normalizeInquiry(text), previous = prior?.attention;
  // Quoted glosses examine exactly the selected speech. Lexical meaning is not historical proof.
  const gloss = text.trim().match(/^What do you mean by [“"](.{1,160})[”"]\?$/i)?.[1];
  if (gloss) {
    const attested = prior?.reply.toLowerCase().includes(gloss.toLowerCase());
    const source = attested ? previous?.trail[previous.cursor] : undefined;
    const lexical = /^[a-z'-]+$/i.test(gloss) ? dictionaryEntry(gloss) : undefined;
    const related = source && [source.claim, source.ground ?? '', previous?.object ?? ''].some(x => x.toLowerCase().includes(gloss.toLowerCase()));
    const context = makeContext('the phrase', gloss, 'discourse', 'meaning', text, [], previous);
    const body = situatedGloss(s, c, gloss, prior, lexical?.gloss, related && source?.ground ? source.ground : undefined);
    return { body, context: { ...context, exhausted: true, certainty: 'unknown' }, intent: lexical ? 'definition' : 'inquiry-boundary' };
  }
  if (prior?.presence && presenceMove(text, prior.presence)) return undefined;
  if (prior?.social?.move && shortPress(text)) return undefined;
  const selected = jurisdictionOf(text, previous, prior?.thread?.kind === 'incident');
  if (previous?.domain === 'personal' && previous.subject === 'childhood' && /\b(the child|that child|as a child)\b/.test(t)) return { ...boundary(previous), body: 'I remember the incident, but not the words spoken then.' };
  if (selected?.scope === 'DiscourseEpistemicScope') {
    const source = previous?.trail[previous.cursor];
    // A warrant examines the statement already made, never re-queries its noun in the ledger.
    const step: ExplanationStep | undefined = source ? { ...source, nextId: undefined } : prior?.fact ? { id: 'discourse:statement', claim: prior.fact.claim, layer: 'personal', certainty: 'interpretation' } : undefined;
    const context = makeContext('the statement', 'what I just said', 'discourse', 'evidence', text, step ? [step] : [], previous);
    const body = source?.ground ? `My reason for saying that was: ${source.ground}.` : prior?.fact?.source === 'observed' ? `I was describing what I observed: ${prior.fact.claim}. That alone does not establish a motive.` : prior?.social?.move ? 'I was responding to the offer we were discussing, not reporting a historical event.' : 'I have no further evidence for that statement. I should not present it as an established fact.';
    return { body, context: { ...context, exhausted: !source?.ground, certainty: source?.ground ? source.certainty : 'unknown' }, step: source?.ground ? step : undefined, intent: 'inquiry-evidence' };
  }
  if (selected?.scope === 'PersonalTraitScope' && selected.operation !== 'repair') {
    if (/\b(childhood|upbringing)\b/.test(t)) {
      const incident = incidentsOf(s, c)[0];
      const step: ExplanationStep | undefined = incident ? { id: `incident:${c.id}:0`, claim: `When I was ${incident.age}, I ${incident.text}`, layer: 'personal', certainty: 'remembered' } : undefined;
      const context = { ...makeContext('childhood', 'my childhood', 'personal', 'origin', text, step ? [step] : [], previous), layer: 'personal' as const };
      return step ? sayStep(context, step) : boundary(context);
    }
    const bodily = bodilyReply(s, c, text, { id: prior?.thread?.kind === 'incident' ? prior.thread.id : undefined, reply: prior?.reply });
    const step: ExplanationStep | undefined = bodily ? { id: bodily.node.id, claim: bodily.node.claim, ground: bodily.node.ground.text, layer: 'personal', certainty: 'remembered' } : undefined;
    const context = { ...makeContext('habit', text.replace(/[?.!]+$/, ''), 'personal', 'cause', text, step ? [step] : [], previous), layer: 'personal' as const };
    return bodily ? { body: bodily.body, context, step, incidentId: bodily.node.id, intent: 'bodily' } : { body: 'I cannot give a childhood reason for that. I do not have a recollection connecting that habit to an incident.', context: { ...context, exhausted: true }, intent: 'inquiry-boundary' };
  }
  if (selected?.scope === 'HistoricalCivicScope' && !['press', 'repair'].includes(selected.operation)) {
    const event = selected.operation === 'event' ? explainEvent(s, c, text) : undefined;
    const record = event?.event ?? (selected.operation === 'event' && /\b(news|happened)\b/.test(t) ? [...ledgerOf(s)].reverse().find(e => e.settlementId === c.communityId && !['trade', 'craft'].includes(e.kind)) : undefined);
    if (!record) {
      const context = makeContext('the practice', text.replace(/[?.!]+$/, ''), 'event', 'origin', text, [], previous);
      return { body: 'I do not know the reason for that practice. I have no record establishing its origin, or even that everyone here follows it.', context: { ...context, exhausted: true, layer: 'institutional' }, intent: 'inquiry-boundary' };
    }
    const causal: ExplanationStep = { id: `event:${record.id}`, claim: eventAccount(s, c, record), layer: 'material', certainty: record.witnesses?.includes(c.id) ? 'observed' : 'reported', cite: record.citation.cite, eventId: record.id };
    const trail = [causal];
    if (event?.ground) {
      causal.nextId = `reading:${record.id}`;
      trail.push({ id: causal.nextId, claim: event.reason, ground: event.ground, layer: 'personal', certainty: 'interpretation', eventId: record.id, cite: event.cite });
    }
    const context = makeContext(record.text, `the ${record.kind} of year ${record.year}`, 'event', 'cause', text, trail, previous, record.id);
    return { ...sayStep(context, causal, `In year ${record.year}, ${causal.claim}. ${causal.certainty === 'observed' ? 'I witnessed that outcome.' : 'That is the surviving account, not my own observation.'}`), intent: 'reasoned' };
  }
  if (selected?.scope === 'LaborCopresenceScope' && selected.operation === 'observation') {
    const activity = activityOf(s, c);
    const step: ExplanationStep = { id: 'work:presence', claim: `I am ${activity.doing}`, layer: 'material', certainty: 'observed' };
    return sayStep(makeContext(tradeOf(c), 'the current activity', 'work', 'meaning', text, [step], previous), step, `It takes effort. I am ${activity.doing}.`);
  }
  if (selected?.operation === 'press' && previous) {
    // Bartlett: a pressed broken warrant is closed by the community's dominant schema — labelled
    // as hearsay at the mythic layer, one step above the institutional demurral, never as record.
    if (previous.subject === 'the practice' && previous.domain === 'event' && previous.trail.length === 0 && !previous.suspended?.trail.some(n => n.id.startsWith('schema:'))) {
      const held = heldFolkExplanation(c, previous.question);
      const r = held?.rationalization ?? rationalizePractice(s, c, previous.question, true);
      if (r) {
        const step: ExplanationStep = { id: `schema:${r.primary}`, claim: r.claim, ground: `No record says so; it is the ${SCHEMA_LABEL[r.primary]} way people here explain such things`, layer: 'mythic', certainty: 'interpretation' };
        const context = { ...makeContext('the practice', previous.object, 'belief', 'origin', previous.question, [step], previous), layer: 'mythic' as const, exhausted: true };
        const teller = held?.fromId ? s.characters.find(p => p.id === held.fromId)?.entries.find(e => e.field === 'Name')?.value : undefined;
        const preface = teller ? `${teller} passed this account to me` : held ? 'This is how I have tried to account for it' : 'No one wrote it down, but people here say';
        return { body: `${preface}: ${sentence(r.claim)} That is an explanation we tell, not evidence of the origin.`, context, step, intent: 'schema-rationalization' };
      }
    }
    return nextStep(previous, text);
  }
  // Specific physical operations need their own craft evidence, not an arbitrary kit answer.
  const physical = t.match(/^(?:why|how) do you (salt|tan|cure|boil|forge|mend|weave|shape|cut|rake|dry|use|make)\s+(.+)$/);
  if (selected?.scope === 'LaborCopresenceScope' && physical && !/^(use|make)$/.test(physical[1] ?? '')) {
    const trade = tradeOf(c);
    const tanning = /tann|hide|leather/.test(trade) && /^(salt|tan|cure)$/.test(physical[1] ?? '') && /\b(hide|skin|leather)s?\b/.test(physical[2] ?? '');
    const context = makeContext(trade, physical[0], 'work', 'method', text, [], previous);
    if (tanning) { const step: ExplanationStep = { id: 'work:hide-preservation', claim: 'Salt draws moisture from the hide and slows decay before it is worked', layer: 'material', certainty: 'interpretation' }; return sayStep({ ...context, trail: [step] }, step); }
    // Other methods are supported only when the operation appears in this trade's actual process.
    if (!workMethod(trade).action.includes(physical[1] ?? '')) return { body: `I cannot explain that operation from my ${trade}'s work. You would need someone who practises it.`, context: { ...context, exhausted: true }, intent: 'inquiry-boundary' };
  }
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
  // A dummy pronoun inside a full predicate ("what would it take to become a X") refers to nothing prior.
  const fullPredicate = t.split(/\s+/).length > 6 && /\b(it|that) (take|takes|took|mean|means|is like|would be)\b|\bto (become|be|make|do|learn|find)\s+\w+/.test(t);
  const anaphor = !fullPredicate && (/\b(it|that|this|those|them|that tool|that way|your teacher)\b/.test(t) || shortPress(t));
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
    return next && !previous.exhausted ? nextStep(previous, text) : boundary(previous);
  }
  if ((workMention || toolMention || explicitItem) && !['method', 'origin', 'meaning'].includes(inquiry) && !shortPress(t)) return undefined;
  // An object's provenance is answered from its own recorded note, not the owner's trade lore.
  if (explicitItem && inquiry === 'origin' && explicitItem.citation.note.trim()) {
    const step: ExplanationStep = { id: `item-origin:${explicitItem.id}`, claim: sentence(explicitItem.citation.note.trim()), layer: 'material', certainty: 'observed', cite: explicitItem.citation.cite };
    return sayStep(makeContext(explicitItem.name, explicitItem.name, 'item', 'origin', text, [step], previous, explicitItem.id), step);
  }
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
      return nextStep(context, text);
    }
    if (previous.domain === 'event' && inquiry === 'origin') return { body: 'I cannot name the first teller unless the account records one.', context: { ...context, inquiry, certainty: 'unknown' }, intent: 'inquiry-boundary' };
  }
  if (shortPress(t) && !previous && prior?.fact) {
    return boundary(makeContext(prior.fact.topic, prior.fact.claim, 'belief', 'cause', text, [], undefined));
  }
  if (selected?.scope === 'LaborCopresenceScope') {
    const context = makeContext(trade, text.replace(/[?.!]+$/, ''), 'work', inquiry, text, [], previous);
    return { body: `I have no explanation for that in my ${trade}'s work.`, context: { ...context, exhausted: true }, intent: 'inquiry-boundary' };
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