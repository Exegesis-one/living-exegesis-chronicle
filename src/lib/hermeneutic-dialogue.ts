// Context-first dialogue. When a council or argument is open, the question is classified against that
// context and answered from the speaker's reading profile (their derivation chain), the living tales of
// their ground and their community's lexicon — never by surface keyword matching. In ambient talk only
// questions about nature, tracing and meaning are intercepted; everything else falls to the old planner.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import type { Dispute } from './dispute';
import { CLAIM, domainsOf, stakeOf } from './objections';
import { readingProfile, rulingClaims } from './character-reading';
import { livingTales, taleFor, type LivingTale } from './etiology';
import { hash } from './library';
import { METHOD_LABEL, type HermeneuticalMethod, type SyntheticClaim } from './hermeneutics';
import { textOf } from './community-text';
import { dictionaryEntry } from './dictionary';

export interface CouncilClaim { subject: string; predicate: string; questionId: string; evidenceIds: string[]; otherCommunityId?: string | undefined }
export type DialogueContext =
  | { kind: 'council'; disputeId: string; claim: CouncilClaim }
  | { kind: 'argument'; withId: string; topic: SyntheticClaim }
  | { kind: 'visit'; withId: string }
  | { kind: 'ambient' };
export type QueryKind = 'what-is-decided' | 'why' | 'trace' | 'what-does-X-mean' | 'who-said' | 'challenge' | 'agree' | 'nature' | 'speculate' | 'unknown';
export interface SemanticWarning { word: string; speakerMeaning: string; otherMeaning: string }
export interface HermeneuticReply { body: string; kind: QueryKind; claim?: SyntheticClaim | undefined; level: number; warning?: SemanticWarning | undefined }

export function councilClaim(d: Dispute): CouncilClaim {
  const subject = d.question.text.replace(/^(At|Concerning) [^:]+:\s*/, '').replace(/\?$/, '');
  const domain = domainsOf(subject)[0] ?? 'authority';
  return { subject, predicate: CLAIM[domain], questionId: d.questionId, evidenceIds: (d.evidence ?? []).map(e => e.eventId).filter((x): x is string => !!x), otherCommunityId: d.otherCommunityId };
}
export const councilContext = (d: Dispute): DialogueContext => ({ kind: 'council', disputeId: d.questionId, claim: councilClaim(d) });

export function classifyQuery(text: string): { kind: QueryKind; word?: string; frame?: string } {
  const t = text.toLowerCase().trim().replace(/[“”"]/g, '');
  const framed = speculationFrame(t);
  if (framed) return { kind: 'speculate', word: framed.referent, frame: framed.frame };
  const mean = t.match(/what (?:do|did) you mean by (?:the |a |an )?([a-z]+)|what is (?:a |an |the )?([a-z]+) to you|what does (?:the word )?([a-z]+) mean|meaning of (?:the word )?([a-z]+)|define ([a-z]+)/);
  if (mean) return { kind: 'what-does-X-mean', word: (mean[1] ?? mean[2] ?? mean[3] ?? mean[4] ?? mean[5])! };
  if (/\b(trace|show me the chain|where does (this|that|it) come from|how did you come to|the chain|lineage of)\b/.test(t)) return { kind: 'trace' };
  if (/^(decide what|what is (being )?decided|what are we deciding|what is at stake|what is this about|what are (we|you) arguing|what('s| is) the (question|matter|dispute)|about what|what specifically)/.test(t) || /\bwhat (specifically )?is (going to be|being) decided\b/.test(t)) return { kind: 'what-is-decided' };
  if (/^(who (ruled|said|decided|judged)|what (is|was) the precedent|has this been ruled|was there a ruling)/.test(t) || /\bprecedent\b/.test(t)) return { kind: 'who-said' };
  if (/^(why|how come|on what (ground|principle)|under what principle|what is your reason|what('s| is) your reason|justify|says who)\b/.test(t)) {
    if (/\bwhy (do|does|is|are|did)\b/.test(t) && !/\byou\b|\bthis\b|\bthat\b|\bit\b/.test(t.replace(/^why (do|does|is|are|did) /, '').split(' ').slice(0, 1).join(' '))) return { kind: 'nature' };
    return { kind: 'why' };
  }
  if (/\b(that is wrong|you are wrong|you're wrong|i dispute|i disagree|you cannot prove|nonsense|not true|you have no right|false)\b/.test(t)) return { kind: 'challenge' };
  if (/^(i accept|that is fair|that's fair|i agree|agreed|fair enough|you are right|you're right)\b/.test(t)) return { kind: 'agree' };
  if (/\b(what (makes|causes)|where does the|how does the)\b/.test(t)) return { kind: 'nature' };
  return { kind: 'unknown' };
}

const nameOf = (c?: CharacterCard) => c ? [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'a neighbour' : 'a neighbour';
const tradeOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value.toLowerCase() ?? 'neighbour';
const low1 = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const stop = (s: string) => /[.!?]$/.test(s) ? s : `${s}.`;
const STAKE_WORDS: Record<string, string> = { water: 'whether I may still take water and fish where the tide permits', food: 'whether my household eats this winter', land: 'whether the ground I work stays mine to work', records: 'whose account of what happened is kept', care: 'who is looked after and who is left', craft: 'whether my work is mine or owed to another', inheritance: 'what passes to my children', authority: 'who may bind my household' };

/** How a lens stands toward a tale: the same story, a different reader. */
const TALE_STANCE: Record<HermeneuticalMethod, (t: LivingTale) => string> = {
  skeptical: t => `That is the story. What I have seen is only ${t.phenomenon.what}; nobody has seen ${t.agent}.`,
  synthetic: t => `The tale gives us a frame: without ${t.agent} there is no measure for ${t.phenomenon.what}, and the work has no season.`,
  dialectical: t => `And the tale turns on itself — whoever keeps the count of ${t.agent} is the one who gains from it.`,
  necessitarian: t => `It cannot be otherwise. ${t.phenomenon.what.replace(/^./, x => x.toUpperCase())} follows from ${t.agent} as the night follows the day.`,
  questioning: t => `But I ask: who first saw ${t.agent}, and why did they tell it that way?`,
  harmonizing: t => `So we keep the custom; it costs each of us a little and keeps all of us.`,
  hermeneutical: t => `What it says is ${t.agent}; what it means is that the ground remembers what we do on it.`,
};

function chainOf(s: AmnesiacState, c: CharacterCard): SyntheticClaim | null {
  return readingProfile(s, c).currentClaim;
}

function respondWhatIsDecided(s: AmnesiacState, c: CharacterCard, ctx: Extract<DialogueContext, { kind: 'council' }>): string {
  const stake = STAKE_WORDS[stakeOf(c)] ?? STAKE_WORDS['authority']!;
  const claim = chainOf(s, c);
  return `Whether ${low1(ctx.claim.subject.replace(/^(who|whether)\s+/i, m => /who/i.test(m) ? 'anyone, and who, ' : ''))} — that is, ${low1(ctx.claim.predicate)}. As a ${tradeOf(c)}, what rides on it for me is ${stake}.${claim ? ` My own reading: ${stop(claim.proposition)}` : ''}`;
}

const ADVERB: Record<HermeneuticalMethod, string> = { skeptical: 'skeptically', synthetic: 'synthetically', dialectical: 'dialectically', necessitarian: 'as necessity', questioning: 'questioningly', harmonizing: 'for harmony', hermeneutical: 'for its hidden meaning' };

function respondWhy(claim: SyntheticClaim, level: number): string {
  const steps = claim.ancestry;
  if (!steps.length) return `Because it is how it was told to me, and nothing has shaken it yet.`;
  const i = Math.max(0, steps.length - 1 - level);
  const step = steps[i]!;
  if (level >= steps.length) {
    const root = steps[0]!, past = level - steps.length;
    const ends = [
      `There is nothing further back than the words themselves: “${root.sourceText.slice(0, 160)}”. That is where it starts.`,
      `Before those words there is only how I read: ${METHOD_LABEL[root.lensMethod]}. Another reader would have found another thing in them.`,
      `If you want to move me, bring me a witness against ${low1(claim.proposition.split(/[,;:]/)[0]!.replace(/[.?]$/, ''))}. Reasons alone will not do it.`,
      `I have walked you down to the root and back up. Ask the others what their root is; I suspect it is not mine.`,
      `You keep asking why, and I keep arriving at the same words. Perhaps that is the answer: I hold it because I cannot read it otherwise.`,
    ];
    return past < ends.length ? ends[past]! : `${ends[past % ends.length]!} (You have pressed me ${level + 1} times now.)`;
  }
  const before = i > 0 ? steps[i - 1]!.outputProposition : step.sourceText;
  return `Because, read ${ADVERB[step.lensMethod]} through ${step.lensSource}, ${low1(before.replace(/[.?]$/, ''))}. From that, ${low1(step.outputProposition.replace(/[.?]$/, ''))}.`;
}

export function respondTrace(claim: SyntheticClaim): string {
  const first = claim.ancestry[0];
  const src = first ? `Source: “${first.sourceText.slice(0, 140)}”${first.sourceAddress ? ` (${first.sourceAddress.bookId}:${first.sourceAddress.page}:${first.sourceAddress.paragraph}:${first.sourceAddress.sentence})` : ''}.` : 'Source: what I was told.';
  const steps = claim.ancestry.map((a, i) => `${i + 1}. Read ${METHOD_LABEL[a.lensMethod]} through ${a.lensSource}${a.mutated ? ' [read in our own text, not the first form]' : ''}: ${stop(a.outputProposition)}`);
  return [src, ...steps, `My position: ${stop(claim.proposition)}`].join(' ');
}

function respondWhatDoesXMean(s: AmnesiacState, c: CharacterCard, word: string, otherCommunityId?: string): { body: string; warning?: SemanticWarning } {
  const mine = s.world?.communities.find(g => g.id === c.communityId);
  const local = mine ? textOf(mine).passages.flatMap(p => p.semanticLayer).find(e => e.word === word) : undefined;
  const otherG = s.world?.communities.find(g => g.id === (otherCommunityId ?? s.playerCommunityId));
  const other = otherG && otherG.id !== mine?.id ? textOf(otherG).passages.flatMap(p => p.semanticLayer).find(e => e.word === word) : undefined;
  const dict = dictionaryEntry(word);
  const meaning = local?.localDenotation ?? dict?.gloss.replace(/^[^:]*:\s*/, '') ?? undefined;
  const tale = mine ? taleFor(s, mine, word) : undefined;
  const body = meaning
    ? `By ${word} we mean ${low1(meaning.replace(/[.]$/, ''))}.${tale ? ` The tale of ${tale.phenomenon.what} speaks of it so.` : ''}`
    : `${word.replace(/^./, x => x.toUpperCase())} is a word I use as everyone here does; I have never had to take it apart.`;
  const theirs = other?.localDenotation ?? (local ? local.sourceDenotation : undefined);
  const warning = theirs && meaning && theirs !== meaning ? { word, speakerMeaning: meaning, otherMeaning: theirs } : undefined;
  return warning ? { body, warning } : { body };
}

function respondWhoSaid(s: AmnesiacState, c: CharacterCard, ctx?: Extract<DialogueContext, { kind: 'council' }>): string {
  const events = s.world?.events ?? [];
  const cited = ctx ? ctx.claim.evidenceIds.map(id => events.find(e => e.id === id)).find(Boolean) : undefined;
  const ruling = rulingClaims(s, c.communityId ?? '').at(-1);
  const e = cited ?? (ruling ? events.find(x => `ruling:${x.id}` === ruling.id) : undefined);
  if (!e) return `Nobody has ruled on it here. There is no precedent, only what each of us has read.`;
  const who = e.witnesses?.length ? `witnessed by ${e.witnesses.slice(0, 3).map(id => nameOf(s.characters.find(x => x.id === id))).join(', ')}` : 'with no witness I could name';
  return `Year ${e.year}: ${stop(e.text)} It was ${who}.${e.textInteraction?.unstable ? ' But the two sides meant different things by their words, and that ruling has never sat easy.' : ''}`;
}

const CHALLENGE: Record<HermeneuticalMethod, (claim: SyntheticClaim) => string> = {
  skeptical: () => `Then show me. I will drop it the moment someone shows me what was witnessed against it.`,
  necessitarian: x => `Saying so does not change what follows. ${stop(x.proposition)}`,
  questioning: () => `Perhaps. Then tell me what you are assuming that I am not — that is the question between us.`,
  dialectical: x => `You may be right, and that is the point: your objection and my claim belong together. ${x.ancestry.at(-1)?.lensSource ? `Read through ${x.ancestry.at(-1)!.lensSource}, the two meet.` : ''}`,
  synthetic: () => `Then give me the frame in which you are right, and I will see if mine fits inside it.`,
  harmonizing: () => `Then let us find the arrangement that leaves neither of us short. I do not need to win this.`,
  hermeneutical: x => `You heard what I said; you have not yet heard what I meant. ${x.ancestry[0] ? `It begins in “${x.ancestry[0].sourceText.slice(0, 80)}”.` : ''}`,
};

const FRAME_WORDS = 'tale|tales|story|stories|legend|myth|origin|meaning|secret|nature|power|source|cause|spirit|song|truth|curse|law|custom|keeper|lord|mother|father';
/** "What is the tale of the fog?" → frame "tale", referent "fog". Pure lexical decomposition. */
export function speculationFrame(t: string): { frame: string; referent: string } | undefined {
  const m = t.match(new RegExp(`\\b(${FRAME_WORDS}) of (?:the |a |an |our |your |this |that )?([a-z][a-z' -]{1,40}?)\\s*[?.!]*$`));
  if (!m) return undefined;
  const referent = m[2]!.trim().split(/\s+/).filter(w => !STOPS.has(w)).join(' ');
  return referent ? { frame: m[1]!.replace(/s$/, '').replace(/^storie$/, 'story'), referent } : undefined;
}
const STOPS = new Set('the a an of and or to in on at is was are be it this that what who why how do does did you your i me my we our they their'.split(' '));
const headNoun = (phrase: string) => phrase.split(/\s+/).filter(w => w.length > 2 && !STOPS.has(w)).at(-1) ?? phrase;

/** A tale whose phenomenon, agent or key the referent names. */
function taleNaming(tales: LivingTale[], referent: string): LivingTale | undefined {
  const r = referent.toLowerCase(), head = headNoun(r);
  return tales.find(t => t.phenomenon.question.test(r) || t.phenomenon.what.includes(head) || t.phenomenon.key === head || t.agent.toLowerCase().includes(head));
}

const SPECULATE: Record<HermeneuticalMethod, (thing: string, gloss: string | undefined, trade: string, kin?: LivingTale) => string> = {
  skeptical: (x, g, tr) => `I have heard no tale of ${x}, and I would not trust one I had not seen proven.${g ? ` What I know is that ${x} is ${g}.` : ''} As a ${tr} I would want to see it before I named a cause.`,
  synthetic: (x, g, tr, k) => `There is no tale of ${x} told here — but if there were, it would have to say what ${x} makes possible${g ? `, since ${x} is ${g}` : ''}. ${k ? `Our tale of ${k.phenomenon.what} would be its elder: whatever ${k.agent} gives, ${x} must take its measure from.` : `A ${tr} would ask what work could not be done without it.`}`,
  dialectical: (x, g, _tr, k) => `No one tells it here. But I would guess any tale of ${x} is really a quarrel — one side says it gives, the other that it takes.${g ? ` It is ${g}, after all.` : ''}${k ? ` Ours of ${k.phenomenon.what} is the same quarrel in other clothes.` : ''}`,
  necessitarian: (x, g, tr) => `If there is a tale of ${x}, it must end where everything ends: ${x} does what its nature forces.${g ? ` And its nature is plain — ${g}.` : ''} A ${tr} learns that nothing happens that could have happened otherwise.`,
  questioning: (x, g, _tr, k) => `A tale of ${x}? Who would tell it, and what would they gain by it?${g ? ` I know ${x} only as ${g}.` : ''}${k ? ` Our tale of ${k.phenomenon.what} began as somebody's answer to a hard winter — perhaps yours did too.` : ''}`,
  harmonizing: (x, g, tr, k) => `I don't know that tale, but I can guess its shape: ${x} keeps some share, and so long as each gives it a little, it harms no one.${g ? ` It is ${g}.` : ''}${k ? ` That is how ours of ${k.phenomenon.what} goes, and the ${tr}s keep to it.` : ''}`,
  hermeneutical: (x, g, _tr, k) => `Nobody here tells of ${x}. But a tale is never about the thing it names — a tale of ${x}${g ? `, which is ${g},` : ''} would be about what we owe and what we fear.${k ? ` As ${k.agent} in our own tale is really the ground remembering us.` : ''}`,
};

/** Speculate from lived position when a framed noun phrase is asked about: tale, dictionary, trade, lens. */
export function speculateOn(s: AmnesiacState, c: CharacterCard, frame: string, referent: string): string {
  const mine = s.world?.communities.find(g => g.id === c.communityId) ?? s.world?.communities.find(g => g.id === s.playerCommunityId);
  const tales = mine ? livingTales(s, mine) : [];
  const lens = readingProfile(s, c).lensAffinity[0]?.method ?? 'questioning';
  const tale = taleNaming(tales, referent);
  if (tale && /tale|story|legend|myth|origin|cause|song|truth|spirit|keeper|lord|mother|father|power|secret|curse/.test(frame)) {
    const told = tale.current.split(/(?<=\.)\s/).slice(0, 2).join(' ').replace(/[,;:—–-]+\s*$/, '.');
    const rival = (lens === 'skeptical' || lens === 'questioning') ? tale.rivals[0] : undefined;
    return `${told} ${TALE_STANCE[lens](tale)}${rival ? ` Some here tell it otherwise: ${low1(rival.text)}` : ''}`;
  }
  const head = headNoun(referent);
  const entry = dictionaryEntry(head);
  const gloss = entry?.gloss.replace(/^[^:]*:\s*/, '').split(/[;.]/)[0]?.trim().replace(/^./, x => x.toLowerCase());
  const kin = tales.find(t => t.phenomenon.domain === (entry?.categories?.[0] ?? '')) ?? tales[hash(c.id + head) % Math.max(1, tales.length)];
  const thing = referent.split(/\s+/).length > 1 ? `the ${referent}` : `the ${head}`;
  if (/meaning|nature/.test(frame)) return `${gloss ? `As I understand it, ${thing} is ${gloss}.` : `I have never had to take ${thing} apart.`} ${SPECULATE[lens](thing, undefined, tradeOf(c), kin).split('. ').slice(-1)[0]}`;
  return SPECULATE[lens](thing, gloss, tradeOf(c), kin);
}

export function respondUnknown(input: string, ctx: DialogueContext, s?: AmnesiacState, c?: CharacterCard): string {
  const nouns = (input.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter(w => !STOPS.has(w) && !/^(that|this|what|with|have|your|from|they|them|then|there|about|would|could|should|tell|know|think)$/.test(w));
  const noun = nouns.find(w => dictionaryEntry(w)) ?? nouns.at(-1);
  if (s && c && noun) return speculateOn(s, c, 'nature', noun) + (ctx.kind === 'council' ? ` But the matter before us is ${low1(ctx.claim.subject.replace(/[.?]$/, ''))}.` : '');
  const known = (input.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter(w => !/^(that|this|what|with|have|your|from|they|them|then|there)$/.test(w))[0];
  const topic = ctx.kind === 'council' ? ctx.claim.subject : ctx.kind === 'argument' ? ctx.topic.proposition : 'what we were speaking of';
  return known
    ? `I follow you as far as “${known}”, but I cannot find your meaning after that. Are you asking what is to be decided, or why I hold what I hold? The matter before us is ${low1(topic.replace(/[.?]$/, ''))}.`
    : `Say it another way. The matter before us is ${low1(topic.replace(/[.?]$/, ''))}, and I would answer you on that.`;
}

/**
 * Answer through the hermeneutical layer. Returns undefined only in ambient/visit talk when the
 * question is not one this layer owns, so the ordinary planner keeps everyday conversation.
 */
export function hermeneuticReply(s: AmnesiacState, c: CharacterCard, asked: string, ctx: DialogueContext, prevLevel = -1, prevKind?: QueryKind): HermeneuticReply | undefined {
  const { kind, word, frame } = classifyQuery(asked);
  const profile = readingProfile(s, c);
  const claim = profile.currentClaim ?? undefined;
  const structured = ctx.kind === 'council' || ctx.kind === 'argument';
  const mine = s.world?.communities.find(g => g.id === c.communityId);
  const lens = profile.lensAffinity[0]?.method ?? 'questioning';
  if (kind === 'speculate' && word) return { body: speculateOn(s, c, frame ?? 'nature', word), kind, claim, level: 0 };
  if (kind === 'nature' || (!structured && /\bwhy (do|does|is|are)\b/i.test(asked))) {
    const tale = taleFor(s, mine, asked);
    if (tale) {
      const told = tale.current.split(/(?<=\.)\s/).slice(0, 2).join(' ');
      const rival = lens === 'skeptical' || lens === 'questioning' ? tale.rivals[0] : undefined;
      return { body: `${told} ${TALE_STANCE[lens](tale)}${rival ? ` Some here say ${low1(rival.text)}` : ''}`, kind: 'nature', claim, level: 0 };
    }
    if (!structured) return undefined;
  }
  if (kind === 'trace' && claim) return { body: respondTrace(claim), kind, claim, level: claim.depth };
  if (kind === 'what-does-X-mean' && word) {
    if (!structured) return undefined; // ambient definitions stay with the dictionary planner
    const r = respondWhatDoesXMean(s, c, word, ctx.kind === 'council' ? ctx.claim.otherCommunityId : undefined);
    return { body: r.body, kind, claim, level: 0, warning: r.warning };
  }
  if (!structured) return undefined;
  switch (kind) {
    case 'what-is-decided': return ctx.kind === 'council' ? { body: respondWhatIsDecided(s, c, ctx), kind, claim, level: 0 } : { body: `Whether ${low1(ctx.topic.proposition)}`, kind, claim, level: 0 };
    case 'why': {
      if (!claim) return { body: `Because that is how it was told to me.`, kind, level: 0 };
      const level = prevKind === 'why' || prevKind === 'what-is-decided' ? prevLevel + 1 : 0;
      return { body: respondWhy(claim, level), kind, claim, level };
    }
    case 'who-said': return { body: respondWhoSaid(s, c, ctx.kind === 'council' ? ctx : undefined), kind, claim, level: 0 };
    case 'challenge': return { body: claim ? CHALLENGE[claim.ancestry.at(-1)?.lensMethod ?? lens](claim) : `Then show me why.`, kind, claim, level: 0 };
    case 'agree': return { body: lens === 'skeptical' || lens === 'questioning' ? `Don't accept it too quickly. I am not sure of it myself.` : `Good. Then let it be said before the others.`, kind, claim, level: 0 };
    case 'trace': return { body: `I have no chain to show you; I hold it because it was told.`, kind, level: 0 };
    default: return undefined; // the ordinary planner answers, with keyword hijacks suppressed
  }
}
