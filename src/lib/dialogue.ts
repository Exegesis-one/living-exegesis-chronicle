import { placeInquiry } from './place-speech';
import { activityOf, angleOf, pastimeReply } from './pastime';
import { familyRecognition } from './kinship';
import { culturalInquiry } from './cultural-inquiry';
import { scholarReply, type CulturalExchange } from './scholar-speech';
import { counterformInquiry } from './counterform-speech';
import { refugeInquiry } from './refugia-speech';
import { lineageAside, lineageInquiry } from './lineage-speech';
// Offline conversation planning: select a relevant fact first, then realise one speech act.
// No language model, arbitrary noun analogy, or invented historical witness.
import { hash } from './library';
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { biographyOf, lifeQuestionOf } from './biography';
import { FOODS, lifeOf } from './livelihood';
import { mindsetOf, reflect } from './mythos';
import { thinkerOf } from './philosophy';
import { conceptsMentioned } from './ontology';
import { commonAnswer } from './common-knowledge';
import { definitionAsked } from './dictionary';
import { cohereResponse } from './coherence';
import { planSocial, type SocialContext } from './social-conversation';
import { parseSpeech, type SpeechAct } from './speech';
import { knowledgeReply, openReply, TRADE_VERBS } from './open-sentence';
import { feudsOf, learningOf } from './colloquy';
import { cooperativeRepair, preferredForm, type ConversationLearning } from './conversation-learning';
import { educatedReply } from './education';
import { answerMove } from './discourse';
import { ambitionAim, ambitionBarriers } from './ambition';
import { actionReply, type ConversationTransaction } from './conversation-actions';
import { personaOf, voiced } from './persona';
import { agendaOpening } from './agency';
import { humidity, weatherAt } from './hydrology';
import { sceneOf, satisfy, verdict } from './scene-model';
import { explainEvent, factQuery } from './world-facts';
import { framed } from './sentence-frames';
import { pursuitRedirect, pursuitReply } from './pursuit';
import { craftAnswer } from './instruction';
import { contextualAnswer, attentionFromFact, type ConversationContext } from './conversation-context';
import { presenceReply, type SharedPresence } from './situated-conversation';
import { bodilyReply } from './bodily-beliefs';
import { WHY, answerContradiction, findContradiction, isKin, propositionOf, reasonFor } from './belief-web';
export { parseSpeech } from './speech';
export type { SpeechAct } from './speech';
import { mindOf, spokenAge, type Mind, type MindBelief, type MindMemory, type ReasoningStyle, type Temperament } from './mind';
import { claimChain, contestsAuthority, pressedGround, reasonAbout } from './hermeneutics';
import { hermeneuticReply, respondUnknown, type DialogueContext, type QueryKind, type SemanticWarning } from './hermeneutic-dialogue';
export type { DialogueContext } from './hermeneutic-dialogue';

export interface ConversationFact { topic: string; claim: string; source: 'observed' | 'remembered' | 'heard' | 'interpretation'; cite?: string | undefined; personId?: string | undefined }
export interface Thread { kind: 'cultural' | 'agenda' | 'incident' | 'memory' | 'belief' | 'doubt' | 'food' | 'trade' | 'custom' | 'self' | 'person'; id?: string | undefined }
export interface ConversationMemory { culturalExchange?: CulturalExchange | undefined; attention?: ConversationContext | undefined; asked: string; reply: string; fact?: ConversationFact | undefined; turns: number; recent: string[]; thread?: Thread | undefined; social?: SocialContext | undefined; reading?: { kind: QueryKind; level: number } | undefined; warning?: SemanticWarning | undefined; transaction?: ConversationTransaction | undefined; presence?: SharedPresence | undefined; /** The interlocutor's assertions this conversation, for non-contradiction. */ claims?: string[] | undefined; /** Goodwill across this conversation, -3..3. */ mood?: number | undefined }
const name = (c?: CharacterCard) => c ? [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'a neighbour' : 'a neighbour';
const clean = (text: string) => text.replace(/[“”]/g, '').replace(/[.]+$/, '');
const lower = (text: string) => clean(text).replace(/^./, x => x.toLowerCase());
const firstPerson = (text: string) => text.replace(/^(Remembers|Learned|Was|Worked|Shared|Traded|Bartered|Hunted|Watched|Saw|Found|Lost)\b/, m => `I ${m.toLowerCase()}`).replace(/\btheir\b/g, 'my').replace(/\bthey\b/g, 'I');

/** Different standards of justification; tradition is never silently upgraded to observation. */
export function justificationOf(c: CharacterCard): string {
  switch (thinkerOf(c)) {
    case 'hume': return 'I want repeated observations, not a story everyone repeats';
    case 'kant': return 'I ask whether the rule could bind us all, including whoever makes it';
    case 'spinoza': return 'I look for the material causes before I assign blame';
    case 'james': return 'I test a belief by what changes when we act on it';
    case 'leibniz': return 'I compare the accounts and ask which explains more without contradicting the rest';
    default: return 'I ask what would disprove my own account before I challenge yours';
  }
}

/** A speech pedigree uses a recorded apprenticeship, not a randomly invented ancestor. */
export function speechPedigree(s: AmnesiacState, c: CharacterCard) {
  const b = biographyOf(s, c);
  return { origin: b.archive.find(e => e.kind === 'apprenticeship')?.text ?? '', standard: justificationOf(c), cadence: hash(c.id + ':voice') % 4 };
}

const TRADE_WORLD = (job: string) =>
  /net|fish|boat/.test(job) ? 'nets or the boats' : /smith|forge|iron/.test(job) ? 'iron or the forge' : /weav|spin|loom/.test(job) ? 'thread or the loom'
  : /wood|carp|join/.test(job) ? 'timber or the bench' : /provision|granar|store/.test(job) ? 'the stores' : /copy|scrib|clerk/.test(job) ? 'the records' : /mason|stone/.test(job) ? 'stone or the wall' : `the ${job}'s work`;

/** In-character reaction when meaning cannot be recovered: temperament × trade × bond, never an error. */
function bewildered(m: Mind, bond: number, asked: string, context: DialogueContext = { kind: 'ambient' }, s?: AmnesiacState, c?: CharacterCard): string[] {
  if (context.kind === 'council' || context.kind === 'argument') return [respondUnknown(asked, context, s, c), `I would answer you, but I need the question put plainly — is it the ruling, the reason, or the evidence you want?`];
  const world = TRADE_WORLD(m.trade), q = /\?$/.test(asked.trim());
  const by: Record<Temperament, string[]> = {
    patient: [`I've heard stranger talk, but not often. What are you really asking me?`, `You'll have to come at that another way. I'm a ${m.trade}; I think in ${world}.`],
    irritable: [`You talk in riddles, and I have work waiting. Say it plainly or let me get on.`, `If that has nothing to do with ${world}, I've no time for it.`],
    wary: [`Strange words usually hide a purpose. What are you after?`, `People here speak plainly. I'd like to know why you don't.`],
    warm: [`You've lost me, friend — but go on, try it again slower.`, `You have an odd way of putting things. Sit down and tell it to me plainly.`],
    curious: [`I don't follow — but I'd like to. Where did you hear talk like that?`, `Is that how they speak where you come from? Explain it to me.`],
    stoic: [`Say it another way. I deal in plain things.`, `That means nothing to me. Ask something I can answer.`],
  };
  const lines = by[m.temperament];
  return bond < 0 ? [`Whatever game you're playing with words, I'm not playing it.`, ...lines] : lines;
}

/** Agenda thread ids carry whose aim it is (w = their own want, p = a task for the stranger) and the stage. */
export function agendaStage(id?: string): { src: 'w' | 'p'; stage: number; steered: boolean } {
  return { src: id?.startsWith('p') ? 'p' : 'w', stage: parseInt((id ?? '').replace(/^[wp]/, ''), 10) || 0, steered: /s$/.test(id ?? '') };
}

/** A spoken inventory names a few distinct things, as a person would, not a ledger dump. */
/** Prepositions and people are arguments of the act, never goods. */
export function tradeObject(text: string): string | undefined {
  const phrase = text.match(/\b(?:sell|buy|trade|swap|barter|exchange)\s+(.+)/i)?.[1];
  if (!phrase || /^(?:with|to|for|from|at|about)\b/i.test(phrase)) return undefined;
  const noun = phrase.replace(/^(?:you|me)\s+/, '').replace(/^(?:some|a|an|the|your|my)\s+/, '').split(/\s+/)[0];
  return noun && !/^(?:with|to|for|from|at|about|you|me|us|them)$/.test(noun) ? noun : undefined;
}
export function listItems(names: string[]): string {
  const plain = [...new Set(names.map(n => n.replace(/^[A-Z][a-z]*[A-Z][a-z]*\s+|^[A-Z][a-z]{1,4}\s+(?=[A-Z])/, '').toLowerCase()))];
  const few = plain.slice(0, 4);
  return few.length < plain.length ? `${few.join(', ')} and some odds and ends besides` : few.length > 1 ? `${few.slice(0, -1).join(', ')} and ${few.at(-1)}` : few[0] ?? 'nothing much';
}

function pickFresh(options: string[], recent: string[], turn: number): string {
  const fresh = options.filter(o => !recent.includes(clean(o)));
  return fresh.length ? fresh[0]! : options[turn % options.length]!;
}

/** Reason-giving comes first outside councils: "why?" walks the web of belief, and a self-contradiction
 *  by the interlocutor is met according to the listener's stance. Assertions are kept per conversation. */
type DialogueMode = { simulation?: boolean; learning?: ConversationLearning; speakerId?: string };
/** Ordinary replies may carry one inherited form of the speaker's own community (lineage-speech.ts). */
export function answerDialogue(s: AmnesiacState, c: CharacterCard, asked: string, lore: string, previous?: ConversationMemory, context: DialogueContext = { kind: 'ambient' }, mode: DialogueMode = {}): { body: string; intent: string; memory: ConversationMemory } {
  const r = answerDialogueFlow(s, c, asked, lore, previous, context, mode);
  if (mode.simulation || context.kind !== 'ambient' || r.intent === 'cultural' || !r.body.endsWith('”')) return r;
  const aside = lineageAside(s, c, asked, r.memory.turns);
  if (!aside || r.memory.reply.includes(aside) || r.memory.recent.slice(0, -1).some(x => x.includes(aside))) return r;
  const reply = `${r.memory.reply} ${aside}`;
  return { ...r, body: `${r.body.slice(0, -1)} ${aside}”`, memory: { ...r.memory, reply, recent: [...r.memory.recent.slice(0, -1), reply] } };
}
function answerDialogueFlow(s: AmnesiacState, c: CharacterCard, asked: string, lore: string, previous: ConversationMemory | undefined, context: DialogueContext, mode: DialogueMode): { body: string; intent: string; memory: ConversationMemory } {
  const saved = mode.simulation ? undefined : [...(c.recollections ?? [])].reverse().find(r => r.withId === 'player' && r.conversation)?.conversation;
  const prior = previous ?? saved;
  const exchange = context.kind === 'ambient' && !mode.simulation ? scholarReply(s, c, asked, prior?.thread?.kind === 'cultural' ? prior.thread.id : undefined, prior?.fact?.topic === 'Scholar reading' ? prior.culturalExchange : undefined) : undefined;
  if (exchange) {
    const said = cohereResponse(exchange.body);
    return { body: `“${said}”`, intent: 'cultural', memory: { asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24),
      culturalExchange: exchange.exchange, thread: { kind: 'cultural', id: exchange.exchange.nodeId }, fact: { topic: 'Scholar reading', claim: said, source: 'interpretation' } } };
  }
  const place = context.kind === 'ambient' ? placeInquiry(s, c, asked) : undefined;
  if (place) {
    const said = cohereResponse(place.body);
    return { body: `“${said}”`, intent: 'lore', memory: { ...prior, culturalExchange: undefined, asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24), attention: undefined,
      fact: { topic: place.current.name, claim: said, source: place.known === place.current ? 'observed' : 'remembered' } } };
  }
  const lineage = context.kind === 'ambient' && !mode.simulation ? lineageInquiry(s, c, asked) : undefined;
  if (lineage) {
    const said = cohereResponse(lineage.body);
    return { body: `“${said}”`, intent: 'cultural', memory: { ...prior, culturalExchange: undefined, attention: undefined, asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24),
      fact: { topic: lineage.term.label, claim: said, source: 'interpretation' }, thread: { kind: 'cultural', id: `lineage:${lineage.term.seedId}` } } };
  }
  const refuge = context.kind === 'ambient' && !mode.simulation && (!prior?.social?.move || prior.social.move.status === 'withdrawn') && !prior?.presence
    ? refugeInquiry(s, c, asked, prior?.thread?.kind === 'cultural' ? prior.thread.id : undefined) : undefined;
  if (refuge) {
    const said = cohereResponse(refuge.body);
    return { body: `“${said}”`, intent: 'cultural', memory: { ...prior, culturalExchange: undefined, attention: undefined, reading: undefined, asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24),
      fact: { topic: refuge.phrase, claim: said, source: 'interpretation' }, thread: { kind: 'cultural', id: refuge.id } } };
  }
  const grief = context.kind === 'ambient' ? counterformInquiry(s, c, asked, prior?.thread?.kind === 'cultural' ? prior.thread.id : undefined) : undefined;
  if (grief) {
    const said = cohereResponse(grief.body);
    return { body: `“${said}”`, intent: 'cultural', memory: { ...prior, culturalExchange: undefined, asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24), attention: undefined,
      fact: { topic: grief.phrase, claim: said, source: grief.knowledge === 'remembered' ? 'remembered' : grief.knowledge === 'reported' ? 'heard' : 'interpretation', personId: grief.sourceId }, thread: { kind: 'cultural', id: grief.id } } };
  }
  const cultural = context.kind === 'ambient' ? culturalInquiry(s, c, asked, prior?.thread?.kind === 'cultural' ? prior.thread.id : undefined) : undefined;
  if (cultural) return { body: `“${cohereResponse(cultural.body)}”`, intent: 'cultural', memory: { ...prior, culturalExchange: undefined, asked, reply: cultural.body, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), cultural.body].slice(-24), attention: undefined, thread: { kind: 'cultural', id: cultural.id } } };
  // Ambition questions are about this resident's situation, never about the prior turn's topic.
  const aim = context.kind === 'ambient' ? ambitionAim(asked) : undefined;
  if (aim) {
    const said = cohereResponse(ambitionBarriers(s, c, aim)[0]!);
    return { body: `“${said}”`, intent: 'ambition', memory: { asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24), thread: prior?.thread, social: prior?.social, mood: prior?.mood, transaction: prior?.transaction, claims: prior?.claims ?? [] } };
  }
  // Resolve the current question before any global keyword or speech-act classifier.
  const attended = context.kind === 'ambient' ? contextualAnswer(s, c, asked, prior) : undefined;
  if (attended) {
    const said = cohereResponse(attended.body);
    return { body: `“${said}”`, intent: attended.intent, memory: { ...prior, asked, reply: said,
      turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24),
      attention: attended.context, thread: attended.incidentId ? { kind: 'incident', id: attended.incidentId } : attended.context.subject === 'childhood' ? { kind: 'memory' } : attended.context.scope !== prior?.attention?.scope ? undefined : prior?.thread,
      fact: attended.step && attended.context.certainty !== 'unknown' ? { topic: attended.context.subject, claim: attended.step.claim,
        source: attended.step.certainty === 'observed' ? 'observed' : attended.step.certainty === 'remembered' ? 'remembered' : attended.step.certainty === 'reported' ? 'heard' : 'interpretation', cite: attended.step.cite } : undefined } };
  }
  const claims = prior?.claims ?? [];
  const speaker = mode.speakerId ? s.characters.find(x => x.id === mode.speakerId) : undefined;
  const toKin = !!speaker && isKin(c, speaker);
  const keep = (r0: { body: string; intent: string; memory: ConversationMemory }) => {
    const p = propositionOf(asked);
    let r = r0;
    const want = personaOf(s, c).want;
    if (context.kind === 'ambient' && r.memory.reply.includes(want) && !(r.memory.thread?.kind === 'agenda' && r.memory.thread.id?.startsWith('w'))) r = { ...r, memory: { ...r.memory, thread: { kind: 'agenda', id: 'w0' } } };
    else if (context.kind === 'ambient' && !r.memory.thread) {
      if (r.memory.reply.includes(want)) r = { ...r, memory: { ...r.memory, thread: { kind: 'agenda', id: 'w0' } } };
      else if (prior?.thread?.kind === 'agenda' && !['farewell', 'insult', 'threat', 'agenda'].includes(r.intent) && !/^(bye|goodbye|farewell)/i.test(asked.trim())) {
        // Drifting off their aim earns one steer back; a second drift lets it go.
        const ag = agendaStage(prior.thread.id);
        if (ag.stage >= 2) r = { ...r, memory: { ...r.memory, thread: prior.thread } };
        else if (!ag.steered) { const steer = pursuitRedirect(s, c, ag.src); r = { ...r, body: r.body.replace(/”$/, ` ${steer}”`), memory: { ...r.memory, reply: `${r.memory.reply} ${steer}`, thread: { kind: 'agenda', id: `${ag.src}${ag.stage}s` } } }; }
      }
    }
    return { ...r, memory: { ...r.memory, attention: r.memory.attention ?? (r.memory.fact ? attentionFromFact(s, c, asked, r.memory.fact, prior?.attention) : /^(bye|goodbye|farewell)/i.test(asked.trim()) ? undefined : prior?.attention), transaction: r.memory.transaction ?? prior?.transaction, claims: p ? [...claims, asked.trim()].slice(-12) : claims } };
  };
  if (context.kind !== 'council' && context.kind !== 'argument') {
    // Permission to share an activity is neither an abstract topic nor a recruitment order.
    const presence = presenceReply(s, c, mindOf(s, c), asked, prior);
    if (presence) {
      const said = cohereResponse(presence.body);
      return { body: `“${said}”`, intent: 'presence', memory: { asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24), presence: presence.shared, thread: prior?.thread, social: prior?.social, mood: prior?.mood, transaction: prior?.transaction, claims } };
    }
    const action = !mode.simulation ? actionReply(s, c, asked, prior) : prior?.transaction ? actionReply(s, c, asked, prior) : undefined;
    if (action) {
      const said = cohereResponse(action.body);
      return keep({ body: `“${said}”`, intent: 'acknowledge', memory: { asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24), transaction: action.transaction, mood: prior?.mood, fact: { topic: 'exchange', claim: action.claim, source: 'observed' } } });
    }
    const bodily = !definitionAsked(asked) ? bodilyReply(s, c, asked, { id: prior?.thread?.kind === 'incident' ? prior.thread.id : undefined, reply: prior?.reply }) : undefined;
    if (bodily) {
      const said = cohereResponse(bodily.body);
      return keep({ body: `“${said}”`, intent: 'bodily', memory: { asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24),
        thread: { kind: 'incident', id: bodily.node.id }, fact: { topic: 'habit', claim: bodily.node.claim, source: 'remembered' }, social: prior?.social, mood: prior?.mood } });
    }
    if (prior?.thread?.kind === 'agenda' && (!prior.social?.move || prior.social.move.status === 'withdrawn') && !definitionAsked(asked)) {
      const { src, stage } = agendaStage(prior.thread.id);
      const r = pursuitReply(s, c, asked, stage, src);
      if (r) {
        const said = cohereResponse(voiced(personaOf(s, c), r.body, `${c.id}:${asked}`, true));
        return keep({ body: `“${said}”`, intent: 'agenda', memory: { asked, reply: said, turns: (prior.turns ?? 0) + 1, recent: [...(prior.recent ?? []), said].slice(-24),
          thread: r.stage === undefined ? undefined : { kind: 'agenda', id: `${src}${r.stage}` }, social: prior.social, mood: prior.mood } });
      }
    }
    const lowAsked = asked.toLowerCase().replace(/[’‘]/g, "'").trim();
    const plainReply = (said: string, intent: string, thread?: Thread) => keep({ body: `“${cohereResponse(said)}”`, intent, memory: { asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24), thread, social: prior?.social, mood: prior?.mood } });
    const workQuestion = /\b(your (work|craft|tools)|vital to|essential to|do you (make|produce)|how do you work)\b/.test(lowAsked);
    const workFollowup = prior?.thread?.kind === 'trade' && /^(why|why is that|how so|what do you mean)[?.!]*$/.test(lowAsked);
    if (workQuestion || workFollowup) return plainReply(craftAnswer(mindOf(s, c).trade, asked), 'lore', { kind: 'trade' });
    // Their trade is who they are, not something to barter.
    if (/\b(what('s| is) your (trade|work|job|craft|occupation|calling)|what do you do( for a living)?|what are you\b(?! (doing|saying|after|talking))|what work do you)\b/.test(lowAsked)) {
      const m = mindOf(s, c);
      return plainReply(`I'm a ${m.trade}. I learned it under ${m.teacher}. ${lore}`, 'lore', prior?.thread?.kind === 'agenda' ? prior.thread : { kind: 'trade' });
    }
    // Factual relations (where someone is, who their kin are, what stands where) are checked in the
    // world model; a "why" about a ledger event gives the recorded cause, then this resident's reason.
    if (!definitionAsked(asked)) {
      const why = explainEvent(s, c, asked);
      if (why) return plainReply(voiced(personaOf(s, c), why.line, `${c.id}:${asked}`, true), 'reasoned', { kind: 'belief', id: `event:${why.event.id}` });
      const fact = factQuery(s, c, asked);
      if (fact) return plainReply(voiced(personaOf(s, c), `${fact.holds ? '' : 'No. '}${fact.claim[0]!.toUpperCase()}${fact.claim.slice(1)} — ${fact.ground}.`, `${c.id}:${asked}`, true), 'scene', prior?.thread);
    }
    // A question about the present scene is true or false in the resident's world model; answer the
    // truth value with its ground in a frame learned from their book, never by word association.
    const sat = !definitionAsked(asked) ? satisfy(sceneOf(s, c), asked) : undefined;
    if (sat && /\?\s*$|^(?:is|are|do|does|have|has|can|where|what|who)\b/i.test(asked.trim()) && !(sat.predicate === 'has' && !sat.holds) && (sat.polar || !['raining', 'snowing', 'cold', 'fair', 'windy'].includes(sat.predicate))) {
      const said = voiced(personaOf(s, c), `${verdict(sat)}${framed(s, c, sat.claim, sat.ground, `${c.id}:${asked}:frame`, prior?.recent ?? []).text}`, `${c.id}:${asked}`, true);
      return plainReply(said, 'scene', prior?.thread);
    }
    // Weather is real: the same sky the atlas shows.
    if (/\b(weather|rain|raining|wind|windy|cold|warm out|sky|storm|snow|season)\b/.test(lowAsked) && !/\b(myth|story|god)\b/.test(lowAsked)) {
      // Asked about the weather, answer with their own ground's humidity, not a fixed mid-value.
      const home = s.world?.communities.find(x => x.id === c.communityId), site = s.world?.infill.find(p => p.id === home?.siteId);
      const wet = site ? humidity(site, s.world!.infill, s.worldSeed ?? 0) : 0.5;
      const w = weatherAt(s.world?.ticks ?? 0, s.worldSeed ?? 0, wet), m = mindOf(s, c);
      const sky = { fair: 'Fair, for once', mist: 'Mist lying in the low ground', drizzle: 'A thin drizzle that gets into everything', rain: 'Rain, and more coming', gale: 'A hard gale — hold onto your hat', frost: 'Frost on the ground', snow: 'Snow' }[w.sky];
      const tie = /fish|net|boat/.test(m.trade) ? (w.strength > 0.6 ? 'Too rough to put the boats out.' : 'Good enough for the boats.') : /farm|plough|forag|herd|shep/.test(m.trade) ? (w.sky === 'rain' || w.sky === 'drizzle' ? 'The ground will be heavy tomorrow.' : 'Fine for the fields.') : /salt|kiln|lime|charcoal/.test(m.trade) ? (w.sky === 'fair' ? 'Good drying weather for my work.' : 'Damp air is no friend to my fires.') : `It's ${w.season}; you get what ${w.season} gives.`;
      return plainReply(`${sky}, and the wind's from the ${w.windName}. ${tie}`, 'wellbeing', prior?.thread);
    }
    // Asked their worth, they answer from what they are proud of — never a word-association on "makes".
    if (/\b(what makes you (important|special|worth|different|matter)|why (are you|should i care about you|do you matter)|who are you to|what are you good for|what are you worth|why are you important)\b/.test(lowAsked)) {
      const per = personaOf(s, c), m = mindOf(s, c);
      const said = cohereResponse(voiced(per, `Important? ${m.temperament === 'stoic' || m.temperament === 'irritable' ? 'I never said I was.' : 'Not very, to anyone past this commons.'} But I'll tell you what I'm proud of: ${per.proud}. And I want ${per.want.replace(/^to /, 'to ')} — that's more than most here can say.`, `${c.id}:${asked}`, true));
      return keep({ body: `“${said}”`, intent: 'self', memory: { asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24), thread: { kind: 'agenda', id: 'w0' }, social: prior?.social, mood: prior?.mood } });
    }
    // A bare "I can"/"yes" with nothing on the table is met with a puzzled prompt, not a bewildered speech.
    if (prior?.thread?.kind !== 'agenda' && /^(i think i can|i can|i could|i will|yes|yeah|aye|sure|i'?ll try)[.!]?$/.test(lowAsked)) {
      const said = `Can what? I've not asked you anything yet — though now you mention it, I want ${personaOf(s, c).want.replace(/^to /, 'to ')}.`;
      return keep({ body: `“${said}”`, intent: 'agenda', memory: { asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24), thread: { kind: 'agenda', id: 'w0' }, social: prior?.social, mood: prior?.mood } });
    }
    const profile = s.world?.civic?.profiles[c.id];
    const socialAct = parseSpeech(asked).act;
    const mythQuestion = !['insult', 'threat', 'offer', 'request', 'promise'].includes(socialAct) && /\b(myth|gods?|creation|first law|flood|first death|founding quarrel)\b/i.test(asked);
    const mindQuestion = /\bwho disagrees\b/i.test(asked) || profile?.minds.some(m => /\b(think|believe)\b/i.test(asked) && asked.toLowerCase().includes(name(s.characters.find(x => x.id === m.id)).toLowerCase())) === true;
    if (!mode.simulation && profile && (mythQuestion || mindQuestion)) {
      const other = mindQuestion ? profile.minds.find(m => asked.toLowerCase().includes(name(s.characters.find(x => x.id === m.id)).toLowerCase())) ?? profile.minds[0] : undefined;
      const episodeIndex = /flood/i.test(asked) ? 2 : /death/i.test(asked) ? 3 : /law/i.test(asked) ? 1 : /quarrel/i.test(asked) ? 4 : 0;
      const held = profile.readings[episodeIndex];
      const said = other ? `From our ${other.observed} exchanges, I think ${name(s.characters.find(x => x.id === other.id))} holds that ${other.belief}. They ${other.aboutMe}. That is my impression, not their private mind.` : held ? `I read it this way: ${held.claim}. Because ${held.reason}. ${held.fromId ? `I reconsidered after hearing ${name(s.characters.find(x => x.id === held.fromId))}.` : 'I still leave room for a better account.'}` : undefined;
      if (said) return keep({ body: `“${cohereResponse(said)}”`, intent: 'reasoned', memory: { asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24), fact: { topic: 'myth', claim: held?.claim ?? other?.belief ?? '', source: 'interpretation' } } });
    }
    const hit = findContradiction(claims, asked);
    if (hit) {
      const said = answerContradiction(s, c, hit, toKin);
      return keep({ body: `“${said}”`, intent: 'contradict', memory: { asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24), thread: prior?.thread, fact: prior?.fact } });
    }
    // What the interlocutor is doing (story request, correction, challenge, small talk, everyday offer)
    // is answered by the person, from their repertoire, before topic engines get a chance to misread it.
    // "What do you know about X?" is answered from the encyclopedia as far as this person could know it.
    const about = asked.toLowerCase().match(/\b(?:tell me (?:about|of)|what do you know (?:about|of)|do you know (?:anything )?(?:about|of)|know anything (?:about|of)|heard (?:of|about)|what can you tell me about)\s+(?:the |a |an |your |any )?([a-z]+)/)?.[1];
    const learned = about && !mode.simulation ? knowledgeReply(s, c, about, `the ${(c.entries.find(e => e.field === 'Occupation')?.value ?? 'neighbour').toLowerCase()}'s work`, `${c.id}:${asked}`) : undefined;
    if (learned && !prior?.recent?.includes(learned)) return keep({ body: `“${cohereResponse(voiced(personaOf(s, c), learned, `${c.id}:${asked}`, true))}”`, intent: 'lore', memory: { asked, reply: learned, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), learned].slice(-24), thread: undefined, fact: undefined, social: prior?.social, mood: prior?.mood } });
    const pastime = !mode.simulation ? pastimeReply(s, c, asked) : undefined;
    if (pastime && !prior?.recent?.includes(pastime)) return keep({ body: `“${cohereResponse(voiced(personaOf(s, c), pastime, `${c.id}:${asked}`, true))}”`, intent: 'pastime', memory: { asked, reply: pastime, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), pastime].slice(-24), social: prior?.social, mood: prior?.mood } });
    const move = answerMove(s, c, asked, prior);
    if (move) {
      let said = cohereResponse(move.body);
      if (prior?.recent?.includes(said)) said = `As I said — ${said.replace(/^./, x => x.toLowerCase())}`;
      return keep({ body: `“${/[.!?]$/.test(said) ? said : said + '.'}”`, intent: move.intent, memory: { asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24),
        thread: move.culturalNodeId ? { kind: 'cultural', id: move.culturalNodeId } : move.dropTopic ? undefined : prior?.thread,
        fact: move.culturalNodeId ? { topic: 'Kept form', claim: said, source: 'interpretation' } : move.dropTopic ? undefined : prior?.fact, social: prior?.social, mood: move.mood } });
    }
    if (WHY.test(asked.trim()) && asked.trim().split(/\s+/).length <= 12) {
      // A thread already on the table (a reading, a pending offer, a remembered fact) keeps its own
      // deeper "why"; the web answers only when that would repeat itself or nothing is on the table.
      if (prior?.fact || prior?.social || prior?.reading) {
        const core = answerDialogueCore(s, c, asked, lore, previous, context, mode);
        const plain = core.body.replace(/^“|”$/g, '');
        if (!prior.recent?.includes(plain) && !/lost me|don't follow|riddles/i.test(plain)) return keep(core);
      }
      const about = asked.replace(WHY, '').trim() || prior?.fact?.claim || prior?.reply;
      let said = cohereResponse(reasonFor(s, c, about, speaker));
      if (prior?.recent?.includes(said)) said = `As I said — ${said.replace(/^./, x => x.toLowerCase())}`;
      return keep({ body: `“${said}”`, intent: 'reasoned', memory: { asked, reply: said, turns: (prior?.turns ?? 0) + 1, recent: [...(prior?.recent ?? []), said].slice(-24), thread: prior?.thread,
        fact: { topic: 'belief', claim: said, source: 'interpretation' } } });
    }
  }
  return keep(answerDialogueCore(s, c, asked, lore, previous, context, mode));
}

function answerDialogueCore(s: AmnesiacState, c: CharacterCard, asked: string, lore: string, previous?: ConversationMemory, context: DialogueContext = { kind: 'ambient' }, mode: { simulation?: boolean; learning?: ConversationLearning; speakerId?: string } = {}): { body: string; intent: string; memory: ConversationMemory } {
  const saved = mode.simulation ? undefined : [...(c.recollections ?? [])].reverse().find(r => r.withId === 'player' && r.conversation)?.conversation;
  const prior = previous ?? saved;
  const recent = prior?.recent ?? [], turn = prior?.turns ?? 0;
  const p0 = parseSpeech(asked), life = lifeOf(c), m = mindOf(s, c), bio = biographyOf(s, c);
  const bond = mode.simulation ? 0 : c.bonds?.['player'] ?? 0;
  const learning = mode.learning ?? (mode.simulation ? undefined : c.playerLearning ?? learningOf(s, c));
  const definition = definitionAsked(p0.text);
  // Context first: an open council or argument is answered from the speaker's reading, never from
  // surface keywords; ambient talk only hands over questions about nature, tracing and meaning.
  const reading = hermeneuticReply(s, c, asked, context, prior?.reading?.level ?? -1, prior?.reading?.kind);
  if (reading) {
    const said = cohereResponse(reading.body);
    const memory: ConversationMemory = { asked, reply: said, turns: turn + 1, recent: [...recent, said].slice(-24), thread: prior?.thread,
      fact: reading.claim ? { topic: 'belief', claim: reading.claim.proposition, source: 'interpretation', cite: reading.claim.ancestry[0]?.lensSource } : undefined,
      reading: { kind: reading.kind, level: reading.level }, ...(reading.warning ? { warning: reading.warning } : {}) };
    return { body: `“${/[.!?]$/.test(said) ? said : said + '.'}”`, intent: 'reasoned', memory };
  }
  const thread = prior?.thread;
  // A resident who named their own aim keeps hold of it: replies to it are answered before anything else.
  const ag = agendaStage(thread?.id), stage = thread?.kind === 'agenda' ? ag.stage : -1;
  const pursuit = stage >= 0 && context.kind === 'ambient' && !definition && (!prior?.social?.move || prior.social.move.status === 'withdrawn') ? pursuitReply(s, c, asked, stage, ag.src) : undefined;
  const socialPlan = pursuit ? undefined : planSocial(p0, m, prior);
  // Short wh-questions continue the topic already on the table instead of searching from zero.
  const short = p0.text.split(/\s+/).length <= 7;
  const followup = !definition && !socialPlan && !!thread && thread.kind !== 'agenda' && short && (/^(who|what|where|when|why|how|and|then|did|was|were)\b/.test(p0.text) || /\b(the child|they|he|she|them|it|that)\b/.test(p0.text))
    && !['offer', 'promise', 'evidence', 'confession', 'request', 'trade', 'insult', 'threat', 'greeting', 'farewell', 'proof', 'contradict', 'repeat', 'curiosity'].includes(p0.act);
  const p = { ...p0, act: followup ? 'followup' as SpeechAct : p0.act };
  let fact: ConversationFact | undefined = followup || ['proof', 'contradict', 'detail', 'repeat', 'cause', 'challenge'].includes(p.act) ? prior?.fact : undefined;
  let next: Thread | undefined = thread;
  let intent: string = p.act;
  const mem = (id?: string) => m.memories.find(x => x.id === id) ?? [...m.memories].sort((a, b) => b.weight - a.weight)[0];
  const tellMemory = (x: MindMemory, opener = true) => {
    const e = x.event.replace(/^(the stranger|they)\b/i, w => w);
    const clause = x.kind === 'childhood' ? `I remember ${e}` : x.kind === 'turning' ? (/^i (was|remember)\b/i.test(e) ? e.replace(/^./, ch => ch.toUpperCase()) : `I was changed by ${e}`) : /^learned\b/i.test(e) ? `I ${e}` : firstPerson(e.replace(/^./, ch => ch.toUpperCase()));
    return opener ? /^I was there when\b/.test(clause) ? `${clause}. I was ${spokenAge(x.ageAtEvent)} then` : `When I was ${spokenAge(x.ageAtEvent)}, ${clause}` : clause;
  };
  const asMemory = (x: MindMemory) => { fact = { topic: 'memory', claim: x.kind === 'childhood' && c.memory ? c.memory.text : x.event, source: 'remembered', cite: c.memory?.citation.cite }; next = { kind: 'memory', id: x.id }; };
  const asBelief = (b: MindBelief) => { fact = { topic: 'belief', claim: b.statement, source: b.source === 'heard' ? 'heard' : 'interpretation' }; next = { kind: 'belief', id: b.id }; };
  const whyBelief = (b: MindBelief): string[] => [...whyBy(b), `${m.maxim} That's how ${m.heritage} raised me to think about it.`];
  const whyBy = (b: MindBelief): string[] => {
    const sup = b.support.map(id => mem(id)).filter(Boolean) as MindMemory[];
    const ground = sup[0] ? tellMemory(sup[0]) : `I've watched it hold every season`;
    switch (m.style) {
      case 'traditionalist': return [`${m.teacher.replace(/^./, x => x.toUpperCase())} kept to it, and the ones before them did too. ${ground}. I owe them that much.`, `Because it was handed to me, and it held. ${ground}.`];
      case 'skeptic': return [`I hold it loosely. ${ground}. One episode is thin ground, and I know it.`, `Honestly? Habit, mostly — and ${ground.replace(/^When/, 'when')}. I'd drop it ${m.unless}.`];
      case 'pragmatist': return [`Because it works. ${ground}. The day it stops working, I'll stop believing it.`, `Look at what happens when people ignore it. ${ground}.`];
      case 'system': return [`Because it fits with everything else I hold — that ${m.beliefs.find(o => o !== b)?.statement ?? 'the work must be done right'}. Pull one thread and the rest goes.`, `${ground}. After that, the whole thing made sense together.`];
      case 'naturalist': return [`Look at the causes, not the blame. ${ground}. It happened because it had to.`, `${ground}. Once I saw why it happened, I stopped being angry at it.`];
      default: return [`Do I? ${ground}. But I keep asking ${m.questions[0]}, and nobody has answered me.`, `Because nobody has shown me otherwise — and I have asked. ${ground}.`];
    }
  };
  let options: string[] = [];
  const lq = lifeQuestionOf(p.text);
  const structured = context.kind === 'council' || context.kind === 'argument';
  const common = structured ? undefined : conceptsMentioned(p.text).find(x => !(x.category === 'food' && p.topic === 'food'));
  const neighbour = s.characters.find(x => x.id !== c.id && x.communityId === c.communityId && p.text.includes(name(x).toLowerCase()));

  if (definition) {
    options = [definition.gloss];
    fact = { topic: 'definition', claim: definition.gloss, source: 'heard', cite: definition.cite };
    next = undefined; intent = 'definition';
  } else if (pursuit) {
    options = [pursuit.body]; intent = 'agenda';
    next = pursuit.stage === undefined ? undefined : { kind: 'agenda', id: `${ag.src}${pursuit.stage}` };
  } else if (socialPlan) {
    options = socialPlan.options; fact = socialPlan.fact; next = undefined;
  } else if (p.act === 'followup' && thread) {
    const sub = /\b(say|said|words|tell|told|speak)\b/.test(p.text) ? 'said' : /^who\b/.test(p.text) ? 'who' : /^when\b|how old/.test(p.text) ? 'when' : /^where\b/.test(p.text) ? 'where' : /^why\b|how come/.test(p.text) ? 'why' : 'next';
    if (thread.kind === 'memory') {
      const x = mem(thread.id)!; asMemory(x);
      options = sub === 'said' ? [`I don't hold the exact words. What I kept was the feeling of it — that ${x.interpretation}.`, `Not much, as I remember it. The silence after said more than the words did.`]
        : sub === 'who' ? [`I was ${spokenAge(x.ageAtEvent)}; I remember what happened better than the faces. Ask the older ones at ${s.world?.communities.find(g => g.id === c.communityId)?.name ?? 'the commons'}.`, `People you wouldn't know now. Most of them are gone.`]
        : sub === 'when' ? [`I was ${spokenAge(x.ageAtEvent)}. Year ${x.year}, if you count the way we count.`]
        : sub === 'where' ? [`Here, more or less. The place has changed more than I have.`]
        : sub === 'why' ? [`Why it happened, I can't tell you for certain. What I took from it is that ${x.interpretation}.`, `I've turned it over for years. My best answer: ${x.interpretation}.`]
        : (() => { const i = m.memories.indexOf(x), after = m.memories[i + 1]; if (after) { asMemory(after); return [`After that? ${tellMemory(after)}.`]; } return [`That's where it ends for me. Life went on.`]; })();
    } else if (thread.kind === 'belief') {
      const b = m.beliefs.find(o => o.id === thread.id);
      const prop = b ? undefined : claimChain(s, c).find(x => x.id === thread.id);
      if (prop) {
        fact = { topic: 'belief', claim: prop.claim, source: 'interpretation', cite: prop.cite };
        options = sub === 'who' ? [`It was not given to me by any one person. It grew out of the telling, generation by generation.`]
          : sub === 'why' || sub === 'next' ? [pressedGround(s, c, prop)]
          : [`If the reading itself were shown false, I would have to begin again. Until then, I hold it.`];
      } else {
        const bb = b ?? m.beliefs[0]!; asBelief(bb);
        options = sub === 'who' ? [bb.source === 'heard' ? `I heard it told before I could judge it. Since then, I've made it my own.` : `Nobody. I came to it myself.`] : sub === 'why' || sub === 'next' ? whyBelief(bb) : [`I'd change my mind ${m.unless}.`];
      }
    } else if (thread.kind === 'doubt') options = [`Because nobody can show me otherwise. That's the trouble with old certainties.`, `I'd stop doubting ${m.unless}.`];
    else if (thread.kind === 'self') { const x = mem(); if (x) { asMemory(x); options = [`${tellMemory(x)}. That stayed with me.`]; } }
    else options = bewildered(m, bond, asked, context, s, c);
    intent = 'followup';
  } else if (contestsAuthority(p.text) && !neighbour) {
    // A challenge to right or obligation is answered from the claim chain before anything generic.
    const reasoned = reasonAbout(s, c, asked);
    if (reasoned) {
      options = [reasoned.body];
      fact = { topic: 'belief', claim: reasoned.prop.claim, source: 'interpretation', cite: reasoned.prop.cite };
      next = { kind: 'belief', id: reasoned.prop.id }; intent = 'reasoned';
    } else { options = bewildered(m, bond, asked, context, s, c); intent = p.act; }
  } else if (lq) {
    intent = 'origin';
    const b = m.beliefs[0]!;
    if (lq === 'age') options = [`${m.age}, by my reckoning.`];
    else if (lq === 'teacher') options = [`I learned the ${m.trade}'s work under ${m.teacher}.`];
    else if (lq === 'believe') { asBelief(b); options = [`I believe ${b.statement}.`, `That ${b.statement}. I'd stake a good deal on it.`]; }
    else if (lq === 'why') { asBelief(b); options = whyBelief(b); }
    else if (lq === 'convince') { asBelief(b); options = [`I'd change my mind ${m.unless}.`]; }
    else { const x = m.memories.find(y => y.kind === 'childhood') ?? mem(); if (x) { asMemory(x); options = [`${tellMemory(x)}. I still think about it.`, `${tellMemory(x)}. ${x.interpretation.replace(/^./, y => y.toUpperCase())} — that's what I took from it.`]; } }
  } else if (p.topic === 'food' && ['request', 'question'].includes(p.act) && !/\b(like|enjoy|love|pleasure)\b/.test(p.text)) {
    const food = FOODS.find(f => (life.stores[f] ?? 0) > 0), sandwich = /sandwich/.test(p.text);
    options = [food ? `${sandwich ? 'No sandwich ready. ' : ''}I have ${life.stores[food]} measure${life.stores[food] === 1 ? '' : 's'} of ${food}. ${bond < 0 || (life.stores[food] ?? 0) < 2 ? 'I need it for my household; do you have something to trade?' : 'We can discuss sharing a portion; it is still in my store.'}` : `I have no food left in my stores. I cannot offer you ${sandwich ? 'a sandwich' : 'a meal'}; I need to find food myself.`];
    fact = { topic: 'food', claim: food ? `I have ${life.stores[food]} measures of ${food}` : 'My food stores are empty', source: 'observed' }; next = { kind: 'food' };
  } else if (/^you('re| are) (a |an |the )?/.test(p.text) && m.trade.split(/\s+/).some(w => w.length > 3 && p.text.includes(w))) {
    // An assertion about the resident's own trade is owned, never treated as wildlife or weather.
    const x = mem();
    options = [`That I am, and have been since ${m.teacher} took me on. ${x ? tellMemory(x) : `The ${m.trade}'s work is all I've known.`}`];
    if (x) asMemory(x); next = { kind: 'self' }; intent = 'self';
  } else if (/\b(like|love|enjoy|fancy|care for)\b/.test(p.text) && p.topic !== 'food') {
    // Preference questions are answered personally: trade affinity first, then schooling.
    const subject = common?.word ?? p.text.match(/(?:like|love|enjoy|fancy|care for)\s+(?:the |a |an |to )?([a-z]+)/)?.[1] ?? '';
    const trade = m.trade.toLowerCase();
    const mine = !!subject && (trade.includes(subject.replace(/s$/, '')) || TRADE_VERBS.some(([re]) => re.test(trade) && re.test(subject)));
    const taught = educatedReply(s, c, asked);
    if (mine) {
      options = [`Like ${subject}? It's my whole life, stranger. ${m.temperament === 'warm' || m.temperament === 'curious' ? `Come by when I'm working and I'll show you why.` : `Ask a ${m.trade} something harder than that.`}`];
      fact = { topic: 'work', claim: `${subject} is my trade`, source: 'observed' }; next = { kind: 'trade' };
    } else if (taught) options = [taught];
    else options = [m.temperament === 'warm' ? `I've no strong feeling on ${subject || 'it'}, but I'll not say no to new things.` : `${subject ? `${subject[0]!.toUpperCase() + subject.slice(1)}?` : 'That?'} I've no strong opinion. ${angleOf(s, c).line}`];
    intent = 'preference';
  } else if (common && !['trade', 'insult', 'threat', 'challenge', 'greeting', 'farewell', 'thanks', 'apology', 'offer', 'promise', 'confession'].includes(p.act) && !neighbour && !/^you('re| are| do| did| have)\b/.test(p.text)) {
    options = commonAnswer(s, c, common.word, common.category, p.text);
    fact = { topic: common.category, claim: common.word, source: 'observed' }; next = undefined; intent = 'common';
  } else if (p.act === 'trade') {
    const goods = tradeObject(p.text);
    const selling = /\b(sell you|i('?ll| will) sell|i have .* to (sell|trade)|want to sell|trade you)\b/.test(p.text);
    const hungry = FOODS.every(f => !(life.stores[f] ?? 0));
    const edible = goods && /^(garlic|onions?|bread|fish|grain|meat|eggs?|apples?|cheese|salt|berries|beans|roots?|food)$/.test(goods);
    const owned = s.items ? s.items.filter(i => i.owner.kind === 'character' && i.owner.id === c.id).map(i => i.name) : life.possessions ?? [];
    options = selling
      ? hungry && edible ? [`${goods![0]!.toUpperCase() + goods!.slice(1)}? My stores are empty, so yes — I'm interested. I've no coin, but I could ${owned[0] ? `part with ${owned[0]}` : `mend something of yours`}.`]
        : edible ? [`${goods![0]!.toUpperCase() + goods!.slice(1)} keeps well enough, but my stores are covered. Try someone hungrier.`] : [`I'm a ${m.trade}, not a merchant. What would I do with ${goods ?? 'that'}?`, `I've no coin for ${goods ?? 'that'}. If you want to barter, offer work.`]
      : goods && !/^(something|anything|things?|goods|wares|it|that|this|one|some)$/.test(goods) && !owned.some(o => o.toLowerCase().includes(goods.replace(/s$/, '')))
        ? [`${goods[0]!.toUpperCase() + goods.slice(1)}? I've no ${goods} to sell. ${owned.length ? `What I have is ${listItems(owned)}.` : `I've only my ${m.trade}'s tools, and those I need.`}`]
      : owned.length ? [`I have ${listItems(owned)}. ${m.temperament === 'wary' ? 'Show me what you have first.' : 'What would you give for it?'}`] : [`I've nothing to sell beyond my ${m.trade}'s tools, and those I need.`];
    if (m.temperament === 'irritable' && !hungry) options = options.map(o => `${o} And be quick about it.`);
    fact = { topic: 'trade', claim: goods ?? 'trade', source: 'observed' }; next = { kind: 'trade' }; intent = 'belongings';
  } else if (p.act === 'curiosity') {
    const x = [...m.memories].sort((a, b) => b.weight - a.weight)[0];
    options = [`There's not much to know. I'm ${spokenAge(m.age)}, a ${m.trade}, and I've been ${m.concern.replace(/^to /, 'trying to ')}. ${x ? `${tellMemory(x)} — if you want to know me, start there.` : ''}`,
      `What do you want to know? I'll tell you this much: I believe ${m.beliefs[0]!.statement}, and I doubt ${m.doubts[0]}.`];
    if (x) asMemory(x); next = { kind: 'self' }; intent = 'origin';
    if (/\bwhat you know\b/.test(p.text)) { asBelief(m.beliefs[1] ?? m.beliefs[0]!); options = [`What I know? That ${(m.beliefs[1] ?? m.beliefs[0]!).statement}. I learned it the hard way.`, `I know the ${m.trade}'s work. Beyond that, I know that ${m.memories[0]?.interpretation ?? 'little is certain'}.`]; }
  } else if (p.act === 'insult' || p.act === 'challenge' || p.act === 'threat') {
    const b = m.beliefs.find(x => x.id === thread?.id) ?? m.beliefs[0]!;
    if (p.act === 'challenge') asBelief(b);
    const custom = /outdated|customs?/.test(p.text) && mindsetOf(s, c) ? mindsetOf(s, c)!.myth.practice : b.statement;
    const by: Record<ReasoningStyle, string> = {
      traditionalist: `My elders heard the same from people like you, and they kept to it anyway. ${custom.replace(/^./, x => x.toUpperCase())} — it outlasted every complaint.`,
      skeptic: `You may be right. But I'd still like to know why ${custom} survived so long if it serves no purpose.`,
      pragmatist: `You don't have to like it. Tell me what works better and I'll listen.`,
      system: `If you pull that out, tell me what holds up the rest.`,
      naturalist: `Calling it foolish doesn't change what causes it.`,
      questioner: `Then tell me — what would you put in its place, and why would that be better?`,
    };
    if (/outdated/.test(p.text)) by[m.style] = `Outdated? ${by[m.style]}`;
    const tone: Record<Temperament, string> = {
      patient: by[m.style], stoic: p.act === 'insult' && custom === b.statement ? `Say what you like. It changes nothing.` : by[m.style],
      warm: p.act === 'insult' ? `That's unkind. ${by[m.style]}` : by[m.style],
      irritable: p.act === 'insult' ? `Watch your mouth in my ${/net|fish/.test(m.trade) ? 'shed' : 'house'}.` : `${by[m.style]} And mind your tone.`,
      wary: `I'll remember you said that.`, curious: p.act === 'insult' ? `Why would you say that to someone you've just met?` : by[m.style],
    };
    const sensory: Record<Temperament, string> = {
      irritable: `And you've a tongue like a dung fork. We're even.`,
      warm: `Honest work leaves a smell. I'll not apologise for it.`,
      stoic: `The work smells. I don't.`,
      wary: `Mind your nose and your manners, stranger.`,
      patient: `Maybe I do. The ${m.trade}'s work is not perfumed. Was there something you wanted?`,
      curious: `Hm. Nobody else mentioned it. Is that what you came to say?`,
    };
    options = p.act === 'insult' && /smell|stink|dirty|filthy|ugly|greasy|disgusting/.test(p.text) ? [sensory[m.temperament]]
      : p.act === 'threat' ? [m.temperament === 'irritable' || m.temperament === 'stoic' ? `Try it, and see who walks away.` : `I'll call the neighbours if you come a step closer.`]
      : /brain|crazy|insane|mad/.test(p.text) ? [m.temperament === 'irritable' ? `My head is clearer than your manners.` : `My mind's sound enough to mend what you can't. Why ask such a thing?`] : [tone[m.temperament], by[m.style]];
    if (bond < -1) options = [`Enough. I won't keep talking while you speak to me like that.`];
    intent = p.act === 'challenge' ? 'challenge' : 'insult';
  } else if (p.act === 'proof' || p.act === 'contradict') {
    const f = fact as ConversationFact | undefined;
    options = f ? [f.source === 'heard' ? `I heard it; I didn't see it. ${justificationOf(c)}.` : f.source === 'interpretation' ? `It's a rule people follow, not a proof. I'd change my mind ${m.unless}.` : f.source === 'remembered' ? `I was there, and I was ${spokenAge(mem(thread?.id)?.ageAtEvent ?? m.age)}. Memory bends, I know. But I don't remember it any other way.` : `I saw it myself. What you make of it is up to you.`]
      : (asBelief(m.beliefs[0]!), whyBelief(m.beliefs[0]!));
  } else if (p.act === 'repeat') options = [`You're right, I keep circling. Ask me something else — about ${m.doubts[0]}, maybe. That troubles me more.`];
  else if (p.act === 'detail' || p.act === 'cause') {
    const x = thread?.kind === 'memory' ? mem(thread.id) : undefined;
    options = x ? [`What I took from it is that ${x.interpretation}. More than that, I can't honestly say.`] : (asBelief(m.beliefs[0]!), whyBelief(m.beliefs[0]!));
  } else if (p.act === 'greeting') {
    const agenda = agendaOpening(s, c);
    if (agenda && agenda.includes(personaOf(s, c).want)) next = { kind: 'agenda', id: 'w0' };
    else if (!agenda && angleOf(s, c).angle === 'help') next = { kind: 'agenda', id: 'p0' };
    options = agenda ? [`${m.temperament === 'wary' ? 'You again.' : 'Hello.'} ${agenda}`] : [`Hello. ${activityOf(s, c).working ? `You've caught me at the ${m.trade}'s work, but I'll stop.` : `I'm ${activityOf(s, c).doing}.`} ${angleOf(s, c).line}`, m.temperament === 'wary' ? `Who's asking?` : m.temperament === 'warm' ? `Well met. Sit, if you like.` : `Yes? What is it?`];
    const speaker = mode.simulation ? s.characters.find(x => x.id === mode.speakerId) : s.characters.find(x => !x.communityId);
    const recognition = speaker ? familyRecognition(s, c, speaker) : undefined;
    if (recognition) options = options.map(line => `${recognition} ${line}`);
  }
  else if (p.act === 'farewell') options = [m.temperament === 'warm' ? `Go safely. Come back when you like.` : `Go on, then.`];
  else if (p.act === 'acknowledge') options = [`All right.`, `Mm.`];
  else if (p.act === 'agreement') options = [fact || thread ? `I said what I meant, and I'll stand by it.` : m.style === 'skeptic' || m.style === 'questioner' ? `Don't agree too quickly. I'm not sure of it myself.` : `Good. Not everyone sees it.`];
  else if (p.act === 'thanks') options = [`You're welcome.`];
  else if (p.act === 'apology') options = [`I hear you. Let us start again.`];
  else if (p.act === 'joke') options = [m.temperament === 'stoic' || m.temperament === 'irritable' ? `I don't see what's funny.` : `Ha. You'd fit in at the table, at least.`];
  else if (p.act === 'confession') options = [m.temperament === 'warm' || m.temperament === 'patient' ? `Many come here that way. You're not the first to wake without a past.` : `That's your trouble, not mine. But I'm listening.`];
  else if (p.act === 'request') options = [m.temperament === 'warm' ? `If I can, I will. What is it exactly?` : `Depends what it costs me. Ask it plainly.`];
  else if (neighbour) {
    const story = life.stories?.find(x => x.fromId === neighbour.id);
    const encounter = [...life.log].reverse().find(e => e.withId === neighbour.id) ?? [...(c.recollections ?? [])].reverse().find(e => e.withId === neighbour.id);
    const feud = feudsOf(s, c).find(f => f.otherId === neighbour.id);
    options = [feud ? `${name(neighbour)} and I have quarrelled more times than I can count — it never ends well between us.` : story ? `${name(neighbour)} told me ${lower(story.tenet)}. I ${story.held === 'believes' ? 'believed it' : story.held === 'doubts' ? 'doubted it' : 'believed part of it'}.` : encounter ? `${firstPerson(clean(encounter.text))}. That's how I know them.` : `I don't know ${name(neighbour)} well. Ask them yourself.`];
    if (story) fact = { topic: 'people', claim: story.tenet, source: 'heard', personId: neighbour.id };
    next = { kind: 'person', id: neighbour.id };
  } else if (/\b(remember|memories|past|happened|before|used to|when you were|grew up|old days|long ago|history|was it like|younger|childhood|years? ago|earlier)\b/.test(p.text)) {
    const x = m.memories.find(y => y.kind === 'childhood') ?? mem();
    const pastEvent = [...life.log].reverse()[0] ?? [...(c.recollections ?? [])].reverse()[0];
    options = [x ? `${tellMemory(x)}.` : '', pastEvent ? `Later, ${firstPerson(clean(pastEvent.text))}.` : '', ...m.memories.filter(y => y !== x).slice(-2).map(y => `${tellMemory(y)}.`)].filter(Boolean);
    if (!options.length) options = [`Those years are dim to me now. What I kept is that ${m.concern}.`];
    if (x) asMemory(x);
    intent = 'origin';
  }
  else if (p.topic === 'food' && /\b(like|enjoy|love|fun|pleasure)\b/.test(p.text)) options = [`Eating for pleasure? ${life.food < 3 ? 'I am too short of food to treat it as amusement.' : `I can enjoy a meal, but ${m.concern} matters more to me.`}`];
  else if (/\b(customs?|myth|legend|stories|story|serpent|gods?|faith|belie[fv]|doubt)\b/.test(p.text)) {
    if (/doubt/.test(p.text)) { options = [`I doubt ${m.doubts[0]}.`, ...(m.doubts[1] ? [`And lately, ${m.doubts[1]}.`] : [])]; next = { kind: 'doubt' }; }
    else { const b = m.beliefs.find(x => x.id === 'b2') ?? m.beliefs[0]!; asBelief(b); options = [`Here we keep this: ${b.statement}. ${b.confidence < 0.5 ? 'I keep it, but I don\'t believe the story behind it.' : 'I hold to it.'}`, `${(whyBelief(b)[0])}`]; }
    intent = 'story';
  } else if (/\b(what do you need|do you need|what do you want|what do you want to talk about|do you want|are you short|lacking)\b/.test(p.text)) { options = [FOODS.every(f => !(life.stores[f] ?? 0)) ? 'Food, plainly. Nothing is left in my stores.' : `What I want is ${personaOf(s, c).want}. Could you help with that?`]; intent = 'need'; next = { kind: 'agenda', id: 'w0' }; }
  else if (/\b(own|carry|possess|belongings|items)\b/.test(p.text)) { const owned = s.items ? s.items.filter(i => i.owner.kind === 'character' && i.owner.id === c.id).map(i => i.name) : life.possessions ?? []; options = [owned.length ? `I own ${listItems(owned)}.` : `Nothing beyond my ${m.trade}'s tools.`]; intent = 'belongings'; }
  else if (/\b(work|taught|learn|craft|job|skill|teach|lesson)\b/.test(p.text)) { options = [lore, `I learned it under ${m.teacher}. ${lore}`]; fact = { topic: 'work', claim: lore, source: 'interpretation' }; intent = 'lore'; }
  else if (/\b(how are|feel|fare|tired)\b/.test(p.text)) { options = [`I am ${life.food < 1 ? 'hungry' : life.food < 3 ? 'getting by on little' : 'fed for now'}, and ${life.morale < 2 ? 'worn down' : 'still able to work'}.`]; intent = 'wellbeing'; }
  else if (p.act === 'question' && /\b(why|who|how)\b/.test(p.text) && /\b(people|town|village|we|you all|everyone|here)\b/.test(p.text)) { const b = m.beliefs[0]!; asBelief(b); options = whyBelief(b); intent = 'story'; }
  else {
    // Before confessing bewilderment, reason from the character's own claim chain.
    const reasoned = reasonAbout(s, c, asked);
    if (reasoned) {
      options = [reasoned.body];
      fact = { topic: 'belief', claim: reasoned.prop.claim, source: 'interpretation', cite: reasoned.prop.cite };
      next = { kind: 'belief', id: reasoned.prop.id }; intent = 'reasoned';
    } else if (thread?.kind === 'belief' && short) {
      // A short press on an open claim ("Decide what?", "Why?") walks one step deeper.
      const prop = claimChain(s, c).find(x => x.id === thread.id) ?? claimChain(s, c)[0];
      if (prop) {
        fact = { topic: 'belief', claim: prop.claim, source: 'interpretation', cite: prop.cite };
        options = [pressedGround(s, c, prop)]; next = thread; intent = 'reasoned';
      } else { options = bewildered(m, bond, asked, context, s, c); intent = p.act === 'nonsense' ? 'comment' : p.act; fact = undefined; }
    } else {
      // Read the sentence itself (frame, verb, object) and answer the action from lived life;
      // never parrot an earlier line back as if it were the topic.
      const taught = educatedReply(s, c, asked);
      const open = openReply(s, c, m, asked);
      const dismissive = /not something|little to say|no answer|no word we use|don't know the word|what has that to do/.test(open[0] ?? '');
      // Repair only when a real concept word was found; otherwise its subjectless fallback was one
      // fixed sentence for every character. Without a subject the varied pools stay untouched.
      const subject = conceptsMentioned(asked)[0]?.word;
      const repair = learning && learning.openness >= 0.55 && dismissive && subject
        ? cooperativeRepair(c, subject, preferredForm(learning)) : undefined;
      options = context.kind === 'ambient' ? [...(repair ? [repair] : []), ...open, ...bewildered(m, bond, asked, context, s, c)] : taught ? [taught] : bewildered(m, bond, asked, context, s, c);
      intent = p.act === 'nonsense' ? 'comment' : p.act; fact = undefined; next = undefined;
    }
  }

  void bio;
  // Learned curiosity invites grounds after a useful answer, not after abuse or a binding offer.
  if (learning && learning.openness >= 0.55 && !structured && !socialPlan && ['preference', 'lore', 'story'].includes(intent)) {
    // Only a curious person asks back, and only now and then — never as a stock tag on every reply.
    if (personaOf(s, c).curiosity >= 0.6 && (hash(`${c.id}:${asked}`) >>> 0) % 3 === 0 && !/\b(i didn'?t ask|not asking)\b/i.test(asked) && /\?\s*$/.test(asked))
      options = options.map(o => /\?/.test(o) ? o : `${o} ${preferredForm(learning) === 'explain' ? 'What have you found yourself?' : 'What makes you ask?'}`);
  }
  // Pressing a topic walks deeper into the mind instead of looping one line.
  if (!socialPlan && ['proof', 'contradict', 'detail', 'cause', 'followup', 'challenge'].includes(p.act)) options = [...options,
    `I'd change my mind ${m.unless}.`, `If I'm honest, I doubt ${m.doubts[0]}.`, `The question I can't settle is ${m.questions[0]}.`,
    ...m.memories.slice().reverse().map(x => `${tellMemory(x)}. That shaped how I see it.`), `I've given you everything I have on that. The rest is guessing.`];
  let body = clean(pickFresh(options.filter(Boolean), recent, turn));
  // Drifting off their aim earns one steer back; a second drift lets it go.
  if (stage >= 0 && !pursuit && !['farewell', 'insult', 'threat'].includes(p.act) && context.kind === 'ambient') {
    if (!ag.steered) { body = `${body.replace(/[.!?]?$/, '.')} ${pursuitRedirect(s, c, ag.src)}`; next = { kind: 'agenda', id: `${ag.src}${stage}s` }; }
    else if (next?.kind === 'agenda') next = undefined;
  }
  const planned = body;
  const cadence = speechPedigree(s, c).cadence;
  if (!['acknowledge', 'thanks', 'farewell'].includes(p.act)) {
    if (cadence === 1 && !definition) body = body.replace(/\. (I|The|A|An|That|This|It|We|They|He|She|My|Our|But|And)\b/, (_, n: string) => `; ${n === 'I' ? n : n.toLowerCase()}`);
    if (cadence === 3) body = body.replace(/^I don't /, 'I honestly don\'t ');
  }
  if (!mode.simulation && !definition && context.kind === 'ambient') body = voiced(personaOf(s, c), body, `${c.id}:${turn}:${asked}`);
  body = cohereResponse(body);
  const memory: ConversationMemory = { asked, reply: body, fact, mood: prior?.mood, turns: turn + 1, recent: [...recent, planned, body].slice(-24), thread: next, social: socialPlan?.social, presence: p.act === 'farewell' ? undefined : prior?.presence };
  return { body: `“${/[.!?]$/.test(body) ? body : body + '.'}”`, intent, memory };
}
