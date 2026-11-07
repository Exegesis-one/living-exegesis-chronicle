// A gloss selects a fragment of speech, not a new fact or a replacement retrieval engine.
import { characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import type { ConversationMemory } from './dialogue';
import { dictionaryEntry } from './dictionary';
import { legalEscalation } from './jurisdiction';
import { categoryOf, normalise } from './ontology';
import { tradeKit } from './resident-items';
import { epistemicTerms } from './compendium';
import { griefPhrase, heldGriefForms } from './counterform-speech';
import { refugeForms } from './refugia-speech';
import { lineageTerms } from './lineage-speech';
export { buildCompendiumEntry } from './compendium';

export interface DialogueSpan { start: number; end: number; text: string; kind: 'person' | 'place' | 'thread' | 'word'; entityId?: string | undefined; head?: string | undefined }
export interface GlossQuestion { id: string; label: string; question: string }
const SOCIAL_ROLE = /^(?:widow|widower|elder|orphan|stranger|neighbou?r|cousin|aunt|uncle|grandmother|grandfather|mother|father|sister|brother|daughter|son|wife|husband|man|woman|boy|girl|lad|lass|smith|miller|shepherd|herder|keeper|priest|healer|midwife)s?$/i;
const lower = (s: string) => s.toLocaleLowerCase();
const wordChar = (s: string) => /[\p{L}\p{N}]/u.test(s);

/** Offsets always address the actual displayed reply, including repeated words. */
export function selectedSpan(reply: string, start: number, end: number): DialogueSpan | undefined {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > reply.length || start >= end) return undefined;
  while (start < end && /\s/.test(reply[start] ?? '')) start++;
  while (end > start && /\s/.test(reply[end - 1] ?? '')) end--;
  const text = reply.slice(start, end);
  if (!text || !/[\p{L}\p{N}]/u.test(text) || text.length > 160) return undefined;
  return { start, end, text, kind: 'word' };
}

export function dialogueSpans(s: AmnesiacState, c: CharacterCard, reply: string, memory?: ConversationMemory): DialogueSpan[] {
  const candidates: DialogueSpan[] = [];
  const mention = (text: string, kind: DialogueSpan['kind'], entityId?: string) => {
    if (text.length < 3) return;
    let at = lower(reply).indexOf(lower(text));
    while (at >= 0) {
      const end = at + text.length;
      if (!(at > 0 && wordChar(reply[at - 1] ?? '')) && !(end < reply.length && wordChar(reply[end] ?? ''))) candidates.push({ start: at, end, text: reply.slice(at, end), kind, entityId });
      at = lower(reply).indexOf(lower(text), at + text.length);
    }
  };
  // Only people the speaker could plausibly mean: neighbours, companions, kin and remembered peers.
  const home = s.world?.communities.find(g => g.id === c.communityId);
  const near = new Set<string>([...(home?.residents ?? []), ...s.characters.filter(x => x.companion).map(x => x.id), ...Object.keys(c.bonds ?? {}),
    ...(c.kin?.parents ?? []), ...(c.kin?.spouseId ? [c.kin.spouseId] : []), ...(c.attentional?.episodes.map(e => e.otherId) ?? []), ...(memory?.attention?.entityId ? [memory.attention.entityId] : [])]);
  for (const person of s.characters) if (near.has(person.id) || person.communityId === c.communityId) mention(characterName(person, 0), 'person', person.id);
  for (const place of s.world?.communities ?? []) if (place.id === c.communityId || memory?.attention?.entityId === place.id) mention(place.name, 'place', place.id);
  const horizon = epistemicTerms(s, c);
  for (const n of heldGriefForms(s, c)) mention(griefPhrase(n), 'thread', n.id);
  for (const f of refugeForms(s, c)) mention(f.phrase, 'thread', f.id);
  for (const t of lineageTerms(s, c)) { mention(t.label, 'thread', `lineage:${t.seedId}`); if (t.role) mention(t.role, 'thread', `lineage:${t.seedId}`); }
  for (const term of horizon) mention(term.text, term.kind === 'person' ? 'person' : term.kind === 'place' ? 'place' : 'thread', term.entityId);
  const a = memory?.attention;
  if (a && memory?.reply === reply) {
    mention(a.object, 'thread', a.entityId);
    if (a.domain === 'work') {
      mention(a.subject, 'thread');
      for (const tool of tradeKit(a.subject).split(/,|\band\b/).map(x => x.trim()).filter(Boolean)) mention(tool, 'thread');
    }
  }
  for (const match of reply.matchAll(/\b[A-Za-z][A-Za-z'-]{2,}\b/g)) {
    if (match.index === undefined) continue;
    const entry = dictionaryEntry(match[0]);
    const role = SOCIAL_ROLE.test(match[0]) ? 'family' : entry?.category;
    if (!role) continue;
    const base: DialogueSpan = { start: match.index, end: match.index + match[0].length, text: match[0], kind: 'word' };
    const described = describedSpan(reply, base);
    // Social roles only highlight as particulars: "the widow two doors down", never bare "widow".
    if (['family', 'occupations'].includes(role)) { if (described !== base) candidates.push({ ...described, kind: 'thread' }); }
    else if (horizon.some(t => normalise(t.text) === normalise(match[0]))) candidates.push(described);
  }
  for (let i = 0; i < candidates.length; i++) { const x = candidates[i]; if (x && x.kind === 'thread') candidates[i] = describedSpan(reply, x); }
  const priority = { person: 0, place: 1, thread: 2, word: 3 };
  const griefIds = new Set([...heldGriefForms(s, c).map(n => n.id), ...refugeForms(s, c).map(f => f.id)]);
  candidates.sort((a, b) => Number(griefIds.has(b.entityId ?? '')) - Number(griefIds.has(a.entityId ?? '')) || priority[a.kind] - priority[b.kind] || (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  const out: DialogueSpan[] = [];
  for (const span of candidates) {
    if (!out.some(x => span.start < x.end && span.end > x.start)) out.push(span);
  }
  return out.sort((a, b) => a.start - b.start);
}

export function glossQuestions(reply: string, span: DialogueSpan, memory?: ConversationMemory): GlossQuestion[] {
  if (reply.slice(span.start, span.end) !== span.text || !selectedSpan(reply, span.start, span.end)) return [];
  const phrase = span.text.replace(/[“”"\r\n]/g, ' ').replace(/\s+/g, ' ').trim();
  const out: GlossQuestion[] = [{ id: 'meaning', label: 'What do you mean?', question: `What do you mean by “${phrase}”?` }];
  if (span.kind === 'person' || span.kind === 'place') out.unshift({ id: 'where', label: span.kind === 'person' ? 'Where are they?' : 'Where is it?', question: `Where is ${phrase}?` });
  // Only the active evidence pointer may be pressed. A highlighted noun cannot pick a myth.
  const a = memory?.reply === reply ? memory.attention : undefined;
  const step = a?.trail[a.cursor];
  const anchored = a && step && [step.claim, step.ground ?? '', a.object, a.subject].some(t => lower(t).includes(lower(span.text)));
  if (anchored) {
    out.push({ id: 'evidence', label: 'How do you know?', question: 'How do you know that?' });
    const next = a.trail.find(n => n.id === step.nextId);
    if (!a.exhausted && next && legalEscalation(a.layer, next.layer)) out.push({ id: 'reason', label: 'Follow the reason', question: 'Why?' });
    if (a.domain === 'work') out.push({ id: 'origin', label: 'Who taught you?', question: 'Who taught you your work?' });
  }
  return out.slice(0, 4);
}
// ---- 5W1H interrogative prism -------------------------------------------------
// Lewis-style scorekeeping: a qualified description ("the widow two doors down")
// picks out one salient particular; a bare head noun can also be asked about as
// the community's customary idea. The idea is always situated in this place, never
// a dictionary entry.
export type Lens = 'who' | 'what' | 'when' | 'where' | 'how' | 'why';
export type PrismMode = 'particular' | 'customary';
export const LENSES: Lens[] = ['who', 'what', 'when', 'where', 'how', 'why'];
const QUALIFIER = /^(?:\s+(?:\w+\s+)?doors?\s+(?:down|up|along|over)|\s+(?:at|by|on|in|near|of|from|across|behind|beyond|under|over|past)\s+(?:the\s+|a\s+|my\s+|our\s+|that\s+)?[\p{L}'-]{3,}(?:\s+[\p{L}'-]{3,})?|\s+who\s+[^,.;:!?]{2,40})/u;
const DETERMINER = /(?:\b(?:the|that|this|my|our|old|young|a|an)\s+)+$/i;

/** Extend a head noun into the definite description the speaker actually used. */
export function describedSpan(reply: string, span: DialogueSpan): DialogueSpan {
  if (span.kind === 'place') return span;
  const after = reply.slice(span.end).match(QUALIFIER)?.[0] ?? '';
  const before = reply.slice(0, span.start).match(DETERMINER)?.[0] ?? '';
  if (!after && span.kind === 'word') return span;
  const start = span.start - before.length, end = span.end + after.replace(/\s+$/, '').length;
  return { ...span, start, end, text: reply.slice(start, end), head: span.head ?? span.text };
}

export function isParticular(span: DialogueSpan): boolean {
  return span.kind === 'person' || span.kind === 'place' || (span.head !== undefined && span.head !== span.text);
}
const clean = (t: string) => t.replace(/[“”"\r\n]/g, ' ').replace(/\s+/g, ' ').trim();
const the = (p: string) => /^(the|that|this|my|our|a|an)\b/i.test(p) || /^\p{Lu}/u.test(p) ? p.replace(/^(a|an)\b/i, 'the') : `the ${p}`;

export function prismQuestions(s: AmnesiacState, c: CharacterCard, reply: string, span: DialogueSpan, lens: Lens, mode: PrismMode, memory?: ConversationMemory): GlossQuestion[] {
  if (reply.slice(span.start, span.end) !== span.text) return [];
  const q = (id: string, question: string): GlossQuestion => ({ id: `${lens}-${mode}-${id}`, label: question, question });
  const a = memory?.reply === reply ? memory.attention : undefined;
  const out: GlossQuestion[] = [];
  if (mode === 'customary') {
    const raw = clean(span.head ?? span.text).toLocaleLowerCase();
    const head = normalise(raw.split(/\s+/).at(-1) ?? raw) === (raw.split(/\s+/).at(-1) ?? raw) ? raw : raw.replace(/\S+$/, normalise(raw.split(/\s+/).at(-1)!));
    const here = s.world?.communities.find(g => g.id === c.communityId)?.name ?? 'here';
    const at = here === 'here' ? 'here' : `in ${here}`;
    const cat = categoryOf(head.split(/\s+/).at(-1) ?? head);
    const art = /^[aeiou]/.test(head) ? 'an' : 'a';
    // The question grammar follows what kind of thing the word names: only roles carry duties.
    const T: Record<Lens, string[]> =
      cat === 'buildings' ? { who: [`Who works at the ${head} ${at}?`], what: [`What happens at the ${head} ${at}?`], when: [`When is the ${head} busiest ${at}?`], where: [`Where does the ${head} stand ${at}?`], how: [`How is the ${head} run ${at}?`], why: [`Why does ${here} keep a ${head}?`] }
      : cat === 'clothing' || cat === 'tools' || cat === 'food' ? { who: [`Who makes ${art} ${head} ${at}?`, `Who goes without ${art} ${head} ${at}?`], what: [`How do people ${at} use ${art} ${head}?`, `What does ${art} ${head} mean to someone ${at}?`], when: [`When do people ${at} need ${art} ${head}?`], where: [`Where do people ${at} get ${art} ${head}?`], how: [`How do people ${at} look after ${art} ${head}?`], why: [`Why do people ${at} value ${art} ${head}?`] }
      : cat === 'animals' || cat === 'trees' ? { who: [`Who deals with the ${head} ${at}?`], what: [`What is the ${head} good for ${at}?`], when: [`When do people ${at} see the ${head}?`], where: [`Where is the ${head} found ${at}?`], how: [`How do people ${at} treat the ${head}?`], why: [`Why do people ${at} speak of the ${head}?`] }
      : cat === 'geography' || cat === 'weather' ? { who: [`Who knows the ${head} best ${at}?`], what: [`What do people ${at} know about the ${head}?`], when: [`When does the ${head} matter most ${at}?`], where: [`Where is the ${head} ${at}?`], how: [`How do people ${at} live with the ${head}?`], why: [`Why does the ${head} matter ${at}?`] }
      : { who: [`Who becomes ${art} ${head} ${at}?`, `Who looks after ${art} ${head} ${at}?`], what: [`What is expected of ${art} ${head} ${at}?`, `What does ${art} ${head} do ${at}?`], when: [`When does someone become ${art} ${head} ${at}?`], where: [`Where does ${art} ${head} live ${at}?`], how: [`How do people ${at} treat ${art} ${head}?`], why: [`Why does it matter to be ${art} ${head} ${at}?`] };
    return T[lens].map((x, i) => q(String(i), x));
  }
  const P = clean(span.text), D = the(P);
  const work = a?.domain === 'work';
  if (span.kind === 'person' || span.head) {
    const T: Record<Lens, string[]> = {
      who: [`Who is ${D}?`, `Who are ${D}'s kin?`],
      what: [`What does ${D} do?`, `What is ${D} like?`],
      when: [`When did you first meet ${D}?`, `When did you last see ${D}?`],
      where: [`Where does ${D} live?`, `Where did ${D} come from?`],
      how: [`How do you know ${D}?`, `How did ${D} come to be here?`],
      why: work ? [`Why did ${D} teach you your work?`, `Why did you study under ${D}?`] : [`Why do you speak of ${D}?`, `Why did you go to ${D}?`],
    };
    out.push(...T[lens].map((x, i) => q(String(i), x)));
  } else if (span.kind === 'place') {
    const T: Record<Lens, string[]> = {
      who: [`Who lives in ${P}?`, `Who first settled ${P}?`],
      what: [`What is ${P} known for?`, `What do people do in ${P}?`],
      when: [`When was ${P} founded?`],
      where: [`Where is ${P}?`],
      how: [`How do you get to ${P}?`, `How do you know ${P}?`],
      why: [`Why did people settle ${P}?`],
    };
    out.push(...T[lens].map((x, i) => q(String(i), x)));
  } else {
    const T: Record<Lens, string[]> = {
      who: [`Who made ${D}?`, `Who uses ${D}?`],
      what: [`What is ${D} for?`, `What do you mean by “${P}”?`],
      when: [`When do you use ${D}?`],
      where: [`Where did you get ${D}?`],
      how: [`How do you use ${D}?`],
      why: [`Why do you need ${D}?`],
    };
    out.push(...T[lens].map((x, i) => q(String(i), x)));
  }
  // Only the active evidence pointer may be pressed.
  const step = a?.trail[a.cursor];
  const anchored = a && step && [step.claim, step.ground ?? '', a.object, a.subject].some(t => lower(t).includes(lower(span.head ?? span.text)));
  if (anchored && lens === 'how') out.push(q('evidence', 'How do you know that?'));
  if (anchored && lens === 'why') {
    const next = a.trail.find(n => n.id === step.nextId);
    if (!a.exhausted && next && legalEscalation(a.layer, next.layer)) out.push(q('reason', 'Why?'));
  }
  return out.slice(0, 3);
}
