import { type Motif } from './library';
import type { AmnesiacState, CharacterCard, Citation, JournalEntry } from './amnesiac';
import type { ResidentQuestion } from './social';
import { rubricReply, type Intent } from './rubric';
import { type ConversationMemory } from './dialogue';
import { domainsOf, objectionGrounds, stakeOf, type ConcernDomain } from './objections';
import { ledgerOf, recordWorldEvent } from './events';
import { interactionBetween, recordTextInteraction, recordVisitInteraction } from './text-interactions';
import type { IntelligibilityResult } from './community-text';
import { fluencyOf, learningOf } from './colloquy';
import { contestBelief, contestableNow, learnFromPlayer, questionTopicOf, type ToneOption } from './contest';
import type { GroundKind } from './belief-web';
import { argueCase, judgeArguments } from './belief-web';
import { legalSystem } from './civic-learning';

/** What a person remembers of an exchange; it shapes how they speak and act later. */
export interface Recollection { text: string; withId: string; tick: number; cite: string; stance: 'favoured' | 'denied' | 'deferred' | 'asked'; intent?: string; conversation?: ConversationMemory }
export interface Ruling { text: string; stance: Stance; motifs: Motif[]; tick: number; by: string; citation: Citation }
export type Stance = 'asker' | 'interjector' | 'common';
export const PLAYER_ID = 'player';
export const NEIGHBOURS_ID = 'neighbours';
export const MAX_RECOLLECTIONS = 12;
export const MAX_LASTING = 40;
/** Vivid recent memories stay word for word; rulings, grudges and kindnesses pushed out are kept as lasting. */
export function keepMemories(c: CharacterCard, all: Recollection[]): Pick<CharacterCard, 'recollections' | 'lasting'> {
  const vivid = all.slice(-MAX_RECOLLECTIONS), out = all.slice(0, Math.max(0, all.length - MAX_RECOLLECTIONS)).filter(r => r.stance !== 'asked');
  return { recollections: vivid, ...(out.length || c.lasting ? { lasting: [...(c.lasting ?? []), ...out.map(({ conversation: _drop, ...r }) => r)].slice(-MAX_LASTING) } : {}) };
}

/** Each dispute has at most two speakers, who speak in turn before anyone decides. */
export interface Dispute {
  communityId: string; askerId: string; questionId: string; interjectorId?: string;
  question: ResidentQuestion; petition: string; interjection?: string;
  options: { stance: Stance; label: string }[];
  evidence?: { eventId?: string | undefined; citation: Citation }[];
  intelligibility?: IntelligibilityResult; otherCommunityId?: string;
}

const nameOf = (c?: CharacterCard) => c ? [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'A neighbour' : 'A neighbour';
const tradeOf = (c?: CharacterCard) => c?.entries.find(e => e.field === 'Occupation')?.value ?? '';
const concernOf = (q: ResidentQuestion) => q.text.replace(/^(At|Concerning) [^:]+:\s*/, '');

export const FRONTIER_TRADES = ['forager', 'woodcutter', 'herder', 'fisher', 'clay gatherer', 'charcoal burner', 'net mender'];

export const bondOf = (c: CharacterCard | undefined, otherId: string) => c?.bonds?.[otherId] ?? 0;
/** Total felt injustice: denied rulings and soured bonds make a person ready to leave. */
export function grievance(c: CharacterCard) {
  return Object.values(c.bonds ?? {}).reduce((n, v) => n + Math.max(0, -v), 0) + (c.recollections ?? []).filter(r => r.stance === 'denied').length;
}

/** The single most affected neighbour: the target first, then shared concerns, opposed trades and old ties. */
export function interjectorFor(s: AmnesiacState, asker: CharacterCard, q: ResidentQuestion) {
  const community = s.world?.communities.find(g => g.id === asker.communityId);
  const pool = s.characters.filter(c => c.id !== asker.id && c.diedAt === undefined && (community?.residents.includes(c.id) || c.id === q.targetResidentId));
  const score = (c: CharacterCard) => (c.id === q.targetResidentId ? 3 : 0)
    + q.motifs.reduce((n, m) => n + (c.motifVector?.[m] ?? 0), 0) * 0.5
    + (stakeOf(c) !== stakeOf(asker) ? 1 : 0) + Math.abs(bondOf(c, asker.id));
  return [...pool].sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id))[0];
}

export function openDispute(s: AmnesiacState, askerId: string, questionId: string): Dispute | null {
  const asker = s.characters.find(c => c.id === askerId), q = asker?.questions?.find(x => x.id === questionId);
  if (!asker || !q || !asker.communityId) return null;
  const who = nameOf(asker), trust = bondOf(asker, PLAYER_ID);
  const past = asker.recollections?.filter(r => r.withId === PLAYER_ID).at(-1);
  const opener = trust > 0 ? `${who} greets you warmly; ${past ? `they remember: “${past.text}”` : 'they trust your judgement'}.`
    : trust < 0 ? `${who} eyes you warily${past ? `, remembering: “${past.text}”` : ''}.` : `${who} sets down their work to speak.`;
  const other = interjectorFor(s, asker, q);
  const reason = ` “${objectionGrounds(s, asker, q.text, other)[0]?.text ?? 'I ask the neighbours to hear the evidence before they decide.'}”`;
  const petition = `${opener} “${concernOf(q)}”${reason}`;
  let interjection: string | undefined;
  const evidence: NonNullable<Dispute['evidence']> = [];
  if (other) {
    const grounds = objectionGrounds(s, other, q.text, asker);
    const ground = grounds[0];
    const line = ground?.text ?? `I need the evidence for “${concernOf(q)}” before I can accept this claim.`;
    for (const g of grounds) if (g.citation) evidence.push({ eventId: g.eventId, citation: g.citation });
    const tie = bondOf(other, asker.id);
    const lead = tie < 0 ? `“Again, ${who}?”` : tie > 0 ? `“I would stand with ${who} in part, but—”` : '';
    interjection = `${nameOf(other)}, ${tradeOf(other).toLowerCase() || 'neighbour'}, steps forward. ${lead} “${line}”`.replace(/\s+/g, ' ');
  }
  const community = s.world?.communities.find(g => g.id === asker.communityId);
  const options: Dispute['options'] = [{ stance: 'asker', label: `Uphold ${who}’s claim` }];
  if (other) options.push({ stance: 'interjector', label: `Side with ${nameOf(other)}` });
  options.push({ stance: 'common', label: `Leave it to the custom of ${community?.name ?? 'the settlement'}` });
  const intelligibility = interactionBetween(s, asker.communityId, other?.communityId);
  return { communityId: asker.communityId, askerId, questionId, ...(other ? { interjectorId: other.id } : {}), ...(intelligibility && other?.communityId ? { intelligibility, otherCommunityId: other.communityId } : {}), question: q, petition, ...(interjection ? { interjection } : {}), options, evidence };
}

function remember(c: CharacterCard, r: Recollection, bondWith: string, delta: number, gain: Motif[]): CharacterCard {
  const vector = { ...(c.motifVector ?? {}) };
  for (const m of new Set(gain)) vector[m] = (vector[m] ?? 0) + 1;
  return { ...c, motifVector: vector, ...keepMemories(c, [...(c.recollections ?? []), r]),
    bonds: delta ? { ...(c.bonds ?? {}), [bondWith]: (c.bonds?.[bondWith] ?? 0) + delta } : c.bonds ?? {} };
}

/** Applies a ruling once: removes the question, updates both speakers' bonds and memories, logs the precedent. */
export function resolveDispute(s: AmnesiacState, d: Dispute, stance: Stance, decree = '', by = PLAYER_ID): { state: AmnesiacState; reactions: string[] } {
  const asker = s.characters.find(c => c.id === d.askerId), other = s.characters.find(c => c.id === d.interjectorId);
  const community = s.world?.communities.find(g => g.id === d.communityId);
  if (!asker || !s.world || !community || !asker.questions?.some(q => q.id === d.questionId)) return { state: s, reactions: [] };
  const tick = s.world.ticks, judge = by === PLAYER_ID ? 'The stranger' : by === NEIGHBOURS_ID ? `The neighbours of ${community.name}` : `${nameOf(s.characters.find(c => c.id === by))}, arbiter of ${community.name}`;
  const concern = concernOf(d.question), cite = d.question.citation.cite;
  const outcome = (c: CharacterCard, won: boolean | null): Recollection => ({ withId: by, tick, cite,
    stance: won === null ? 'deferred' : won ? 'favoured' : 'denied',
    text: (won === null ? `${judge} left “${concern}” to custom.` : won ? `${judge} upheld my side on “${concern}”` : `${judge} ruled against me on “${concern}”`) + (decree.trim() ? ` The ruling was: “${decree.trim()}”` : '') });
  const askerWon = stance === 'asker' ? true : stance === 'interjector' ? false : null;
  const reactions: string[] = [];
  const characters = s.characters.map(c => {
    if (c.id === asker.id) {
      reactions.push(askerWon === null ? `${nameOf(c)} nods slowly: “Then the custom must carry it.”` : askerWon ? `${nameOf(c)}: “I will remember that you heard me.”` : `${nameOf(c)} turns away: “I will remember this.”`);
      const next = remember(c, outcome(c, askerWon), by, askerWon === null ? 0 : askerWon ? 1 : -1, askerWon ? d.question.motifs : []);
      const withRival = other && askerWon === false ? { ...next.bonds, [other.id]: (next.bonds?.[other.id] ?? 0) - 1 } : next.bonds;
      return { ...next, bonds: withRival ?? {}, questions: (c.questions ?? []).filter(q => q.id !== d.questionId) };
    }
    if (other && c.id === other.id) {
      const won = askerWon === null ? null : !askerWon;
      reactions.push(won === null ? `${nameOf(c)} shrugs: “Custom, then. For now.”` : won ? `${nameOf(c)}: “That is fair, and it will be remembered.”` : `${nameOf(c)} says nothing, but the silence is noted.`);
      const next = remember(c, outcome(c, won), by, won === null ? 0 : won ? 1 : -1, won ? d.question.motifs : []);
      return won === false ? { ...next, bonds: { ...next.bonds, [asker.id]: (next.bonds?.[asker.id] ?? 0) - 1 } } : next;
    }
    return c;
  });
  const winner = stance === 'asker' ? nameOf(asker) : stance === 'interjector' ? nameOf(other) : `the custom of ${community.name}`;
  const text = decree.trim() ? `${judge} decrees: “${decree.trim()}” (in favour of ${winner})` : `${judge} rules on “${concern}” in favour of ${winner}.`;
  const citation: Citation = { ...d.question.citation, note: text };
  const ruling: Ruling = { text, stance, motifs: d.question.motifs, tick, by, citation };
  const communities = s.world.communities.map(g => g.id === community.id ? { ...g, rulings: [...(g.rulings ?? []), ruling] } : g);
  const entry: JournalEntry = { chapter: s.chapter, phase: s.phase, heading: `${by === PLAYER_ID ? 'Ruling' : 'Settled among neighbours'} in ${community.name}`, text: `${d.petition}\n\n${d.interjection ?? ''}\n\n${text}`.replace(/\n{3,}/g, '\n\n'), citation, tick };
  const state = recordWorldEvent({ ...s, characters, world: { ...s.world, communities }, journal: [...s.journal, entry] }, {
    id: `ruling-${d.communityId}-${d.questionId}`, year: Math.floor(tick / 12) + 1, tick, kind: 'ruling', text,
    motifs: d.question.motifs, citation, settlementId: community.id, witnesses: [asker.id, ...(other ? [other.id] : [])],
    ...(by !== PLAYER_ID ? { arbitration: { domain: domainOf(d), pair: pairOf(d), outcome: by === NEIGHBOURS_ID ? 'informal' as const : 'formal' as const, questionId: d.questionId,
      ...(stance !== 'common' ? { winnerId: stance === 'asker' ? asker.id : other?.id } : {}), ...(by !== NEIGHBOURS_ID ? { arbiterId: by } : {}) } } : {}),
  });
  const warned = d.otherCommunityId ? recordTextInteraction(state, d.communityId, d.otherCommunityId, `resolution-${d.questionId}`, text, citation, [asker.id, ...(other ? [other.id] : [])], true) : state;
  if (d.intelligibility?.semanticFalseMatches.some(c => c.dangerLevel === 'dangerous')) reactions.push('The ruling rests on words the households do not share. Unless both meanings were clarified, this agreement remains unstable.');
  return { state: by === PLAYER_ID ? warned : appointArbiter(warned, d), reactions };
}

const domainOf = (d: Dispute): ConcernDomain => domainsOf(d.question.text)[0] ?? 'authority';
const pairOf = (d: Dispute) => [d.askerId, ...(d.interjectorId ? [d.interjectorId] : [])].sort();
/** Standing offices come from actual episodes, not a second mutable set of counters. */
export function arbiterFor(s: AmnesiacState, communityId: string, domain: ConcernDomain): CharacterCard | undefined {
  const appointment = [...ledgerOf(s)].reverse().find(e => e.settlementId === communityId && e.arbitration?.domain === domain && e.arbitration.outcome === 'appointment');
  return s.characters.find(c => c.id === appointment?.arbitration?.arbiterId && c.communityId === communityId);
}
function appointArbiter(s: AmnesiacState, d: Dispute): AmnesiacState {
  const domain = domainOf(d), pair = pairOf(d);
  if (arbiterFor(s, d.communityId, domain)) return s;
  const episodes = ledgerOf(s).filter(e => e.settlementId === d.communityId && e.arbitration?.domain === domain);
  const clashes = episodes.filter(e => e.arbitration?.outcome === 'self-help' && e.arbitration.pair.join('|') === pair.join('|'));
  const wins = new Map<string, number>();
  for (const e of episodes) if (e.arbitration?.outcome === 'informal' && e.arbitration.winnerId) wins.set(e.arbitration.winnerId, (wins.get(e.arbitration.winnerId) ?? 0) + 1);
  if (clashes.length < 2 && ![...wins.values()].some(n => n >= 2)) return s;
  const candidates = s.characters.filter(c => c.communityId === d.communityId && !pair.includes(c.id));
  // Fluent talkers — those who win real conversations — are trusted first to settle quarrels.
  const fluent = new Map(candidates.map(c => [c.id, fluencyOf(s, c)]));
  const arbiter = candidates.sort((a, b) => (fluent.get(b.id)! - fluent.get(a.id)!) || Number(/reeve|bailiff|copyist|chronicler/.test(tradeOf(b))) - Number(/reeve|bailiff|copyist|chronicler/.test(tradeOf(a))) || grievance(a) - grievance(b) || a.id.localeCompare(b.id))[0];
  if (!arbiter) return s; // A two-person settlement cannot appoint an independent third party yet.
  const tick = s.world?.ticks ?? 0;
  const text = `${nameOf(arbiter)} is named standing arbiter for ${domain} in ${s.world?.communities.find(g => g.id === d.communityId)?.name ?? 'the settlement'}, after ${clashes.length >= 2 ? 'repeated unilateral acts between the same neighbours' : 'repeated one-sided informal verdicts'}.`;
  const citation = { ...d.question.citation, note: text };
  return recordWorldEvent({ ...s, journal: [...s.journal, { chapter: s.chapter, phase: s.phase, heading: 'A standing arbiter', text, citation, tick }] }, {
    id: `arbiter-${d.communityId}-${domain}`, kind: 'ruling', text, citation, motifs: d.question.motifs, year: Math.floor(tick / 12) + 1, tick, settlementId: d.communityId, witnesses: [...pair, arbiter.id],
    arbitration: { domain, pair, outcome: 'appointment', arbiterId: arbiter.id, questionId: d.questionId },
  });
}

/** Magnitude-first: a real grudge (>= 1) toward the rival is direct unless other friction (>= 1) shares under 75%. */
export function selfHelpProvenance(actor: CharacterCard, rivalId: string | undefined): { mode: 'direct' | 'displaced' | 'mixed'; toward: number; total: number } {
  const total = grievance(actor), toward = rivalId ? Math.max(0, -bondOf(actor, rivalId)) : 0, other = total - toward;
  const mode = toward < 1 ? 'displaced' : other < 1 || toward / Math.max(total, 1e-9) >= 0.75 ? 'direct' : 'mixed';
  return { mode, toward: Math.round(toward * 100) / 100, total: Math.round(total * 100) / 100 };
}
/** A recorded unilateral assertion of access, not an invented inventory transfer or legal title. */
export function applySelfHelp(s: AmnesiacState, d: Dispute, actorId: string, player = false): AmnesiacState {
  const actor = s.characters.find(c => c.id === actorId);
  const episodeId = `self-help-${d.communityId}-${d.questionId}`;
  if (!s.world || !actor || !pairOf(d).includes(actorId) || !s.characters.find(c => c.id === d.askerId)?.questions?.some(q => q.id === d.questionId) || ledgerOf(s).some(e => e.id === episodeId)) return s;
  const rivalId = pairOf(d).find(id => id !== actorId), tick = s.world.ticks;
  const provenance = selfHelpProvenance(actor, rivalId);
  const text = `${nameOf(actor)} acts without a ruling: they assert access on “${concernOf(d.question)}” despite ${nameOf(s.characters.find(c => c.id === rivalId))}’s objection. The right remains contested.`;
  const citation = { ...d.question.citation, note: text };
  const characters = s.characters.map(c => {
    let next = c;
    if (c.id === actorId || c.id === rivalId) next = remember(c, { withId: c.id === actorId ? rivalId ?? NEIGHBOURS_ID : actorId, tick, cite: citation.cite, stance: c.id === actorId ? 'favoured' : 'denied', text }, c.id === actorId ? rivalId ?? NEIGHBOURS_ID : actorId, -1, []);
    return !player && c.id === d.askerId ? { ...next, questions: (next.questions ?? []).filter(q => q.id !== d.questionId) } : next;
  });
  const state = recordWorldEvent({ ...s, characters, journal: [...s.journal, { chapter: s.chapter, phase: s.phase, heading: 'Unilateral action', text, citation, tick }] }, {
    id: episodeId, kind: 'dispute', text, citation, motifs: d.question.motifs, year: Math.floor(tick / 12) + 1, tick, settlementId: d.communityId, witnesses: pairOf(d), actorId, ...(rivalId ? { targetId: rivalId } : {}),
    arbitration: { domain: domainOf(d), pair: pairOf(d), outcome: 'self-help', actorId, questionId: d.questionId, provenance },
  });
  return appointArbiter(state, d);
}

/** Neighbours settle an old question themselves, weighing concern, loyalties and precedent. */
export function settleAmongNeighbours(s: AmnesiacState, askerId: string, questionId: string): AmnesiacState {
  const d = openDispute(s, askerId, questionId);
  if (!d) return s;
  const asker = s.characters.find(c => c.id === askerId), other = s.characters.find(c => c.id === d.interjectorId);
  const community = s.world?.communities.find(g => g.id === d.communityId);
  // Each side gives (or refuses to give) reasons; the arbiter weighs them, imperfectly.
  const law = legalSystem(s, d.communityId);
  const arbiter = arbiterFor(s, d.communityId, domainOf(d)) ?? (law.stage !== 'custom' ? s.characters.filter(c => c.communityId === d.communityId && c.diedAt === undefined && !pairOf(d).includes(c.id)).sort((a, b) => fluencyOf(s, b) - fluencyOf(s, a))[0] : undefined);
  const concern = concernOf(d.question);
  if (!asker) return s;
  const argA = argueCase(s, asker, concern, other), argB = other ? argueCase(s, other, concern, asker) : undefined;
  const verdict = judgeArguments(s, arbiter, argA, argB);
  // When reasons weigh evenly, standing interest and precedent still tip the scale.
  const weight = (c: CharacterCard | undefined, st: Stance) => !c ? -1 : d.question.motifs.reduce((n, m) => n + (c.motifVector?.[m] ?? 0), 0)
    + (community?.rulings ?? []).filter(r => r.stance === st && r.motifs.some(m => d.question.motifs.includes(m))).length - grievance(c) * 0.5;
  const wa = weight(asker, 'asker'), wb = weight(other, 'interjector');
  const stance: Stance = verdict.winner !== 'common' ? verdict.winner : Math.abs(wa - wb) < 1 ? 'common' : wa > wb ? 'asker' : 'interjector';
  const loser = stance === 'asker' ? other : stance === 'interjector' ? asker : undefined;
  if (loser && grievance(loser) >= 2) return applySelfHelp(s, d, loser.id);
  const precedents = ledgerOf(s).filter(e => e.settlementId === d.communityId && e.arbitration?.domain === domainOf(d) && e.kind === 'ruling').slice(-2);
  const decree = `${nameOf(asker)}: “${argA.line}”${argB && other ? ` ${nameOf(other)}: “${argB.line}”` : ''} — ${verdict.decree}${law.stage !== 'custom' ? ` Both sides were heard under the ${law.stage === 'court' ? 'standing court' : 'recorded hearing'}; ${precedents.length ? `the rulings of years ${precedents.map(e => e.year).join(' and ')} were considered, with this case judged on its own grounds` : 'no relevant precedent was found'}.` : ''}`;
  return resolveDispute(s, d, stance, decree, arbiter?.id ?? NEIGHBOURS_ID).state;
}

/** The player's own question: the resident answers from their trade, memory and what they hold against others. */
export function askOwnQuestion(s: AmnesiacState, residentId: string, asked: string): { state: AmnesiacState; reply: string } {
  const c = s.characters.find(x => x.id === residentId);
  if (!c || !asked.trim()) return { state: s, reply: '' };
  const who = nameOf(c), trade = tradeOf(c).toLowerCase() || 'neighbour';
  const lastAsked = [...(c.recollections ?? [])].reverse().find(r => r.withId === PLAYER_ID && r.stance === 'asked');
  const rubric = rubricReply(s, c, asked, lastAsked?.intent as Intent | undefined);
  const { memory, intent } = rubric;
  // Repetition is keyed on the question's topic, not the reply text, which always varies.
  const topic = questionTopicOf(asked);
  const recent = [...(c.recollections ?? [])].filter(r => r.withId === PLAYER_ID && r.stance === 'asked').slice(-3).map(r => questionTopicOf(r.text.replace(/^The stranger asked me: “|”$/g, '')));
  // Successive short why moves traverse different evidence edges; they are not repetition
  // merely because the typed question is identical.
  const repeated = recent.includes(topic) && !memory.attention;
  const reply = repeated ? `${['You asked me that already.', 'We have been over this.', 'That again?'][recent.length % 3]} ${rubric.reply}` : rubric.reply;
  const hostile = /(fool|idiot|stupid|shut up|liar)/i.test(asked);
  const learned = learnFromPlayer(c, learningOf(s, c), repeated ? 'boundary' : /\?/.test(asked) ? 'inquire' : 'explain', { turns: 1, grounded: repeated ? 0 : 1, reciprocal: /\?/.test(asked) ? 1 : 0, repairs: 0, repetition: repeated ? 1 : 0, hostile });
  void who; void trade;
  const tick = s.world?.ticks ?? 0;
  const cite = c.memory?.citation ?? c.entries[0]?.citation;
  const characters = s.characters.map(x => x.id === c.id ? remember(learned, { withId: PLAYER_ID, tick, cite: cite?.cite ?? '', stance: 'asked', intent, conversation: memory, text: `The stranger asked me: “${asked.trim()}”` }, PLAYER_ID, 0, []) : x);
  const entry: JournalEntry = { chapter: s.chapter, phase: s.phase, heading: `You ask ${who}`, text: `“${asked.trim()}”\n\n${reply}`, citation: cite ? { ...cite, note: reply } : null, tick };
  const next = { ...s, characters, journal: [...s.journal, entry] };
  return { state: c.communityId && cite ? recordVisitInteraction(next, c.communityId, `The stranger and ${who} spoke: “${asked.trim()}” ${reply}`, cite, c.id) : next, reply };
}

/** The player contradicts the resident's most open belief, with a ground and a tone. Recorded like any visit. */
export function contradictResident(s: AmnesiacState, residentId: string, groundKind: GroundKind | undefined, groundText: string | undefined, tone: ToneOption | undefined): { state: AmnesiacState; reply: string; said: string; winner?: 'npc' | 'player' | 'neither' } {
  const c = s.characters.find(x => x.id === residentId);
  const node = c && contestableNow(s, c);
  if (!c || !node) return { state: s, reply: 'They hold nothing you can take hold of.', said: '' };
  const r = contestBelief(s, c, node, groundKind, groundText, tone);
  const said = `${tone === 'blunt' ? "You're wrong" : tone === 'precise' ? 'To be more precise' : 'Actually'} — ${node.claim}? ${groundText?.trim() || (groundKind ? '' : "I don't believe it.")}`.trim();
  const tick = s.world?.ticks ?? 0, cite = c.memory?.citation ?? c.entries[0]?.citation, who = nameOf(c);
  const learned = learnFromPlayer(c, learningOf(s, c), r.winner === 'player' ? 'repair' : 'boundary', { turns: 1, grounded: groundKind ? 1 : 0, reciprocal: 1, repairs: r.winner === 'player' ? 1 : 0, repetition: 0, hostile: tone === 'blunt' && r.touchy });
  const delta = r.winner === 'player' ? 1 : tone === 'blunt' && r.touchy ? -1 : 0;
  const characters = s.characters.map(x => x.id === c.id ? remember(learned, { withId: PLAYER_ID, tick, cite: cite?.cite ?? '', stance: 'asked', intent: 'contradict', text: `The stranger contradicted me: that ${node.claim}` }, PLAYER_ID, delta, []) : x);
  const entry: JournalEntry = { chapter: s.chapter, phase: s.phase, heading: `You contradict ${who}`, text: `${said}\n\n${r.said}`, citation: cite ? { ...cite, note: r.said } : null, tick };
  return { state: { ...s, characters, journal: [...s.journal, entry] }, reply: r.said, said, winner: r.winner };
}
