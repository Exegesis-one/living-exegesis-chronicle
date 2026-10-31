// A dispute council that keeps turning until the player stops: each round the player speaks or acts,
// then every participant answers in turn with an opinion, a question or an action of their own.
// Pure and deterministic: reasoning is built from memory, precedent, ties and trade, never from AI.
import { hash } from './library';
import type { AmnesiacState, CharacterCard, JournalEntry } from './amnesiac';
import { lifeOf } from './livelihood';
import { applySelfHelp, bondOf, grievance, PLAYER_ID, type Dispute } from './dispute';
import { thinkerOf, type Thinker } from './philosophy';
import { objectionGrounds, councilProposal, type ObjectionGround } from './objections';
import type { Citation } from './amnesiac';
import { rubricReply } from './rubric';
import type { ConversationMemory } from './dialogue';

import { councilContext } from './hermeneutic-dialogue';
import { councilInquiry } from './council-inquiry';
export type PlayerMove = 'ask' | 'inspect' | 'witness' | 'compromise' | 'press';
export type LineKind = 'player' | 'opinion' | 'question' | 'action';
export interface CouncilLine { speakerId: string; kind: LineKind; text: string; round: number; grounds?: string | undefined; citation?: Citation | undefined; eventId?: string | undefined; warning?: string }
export interface Council { round: number; log: CouncilLine[]; lean: Record<string, number>; used: Record<string, string[]>; pledges: string[]; conversations?: Record<string, ConversationMemory>; jurisdiction?: { regime: import('./phrase-regimes').PhraseRegime; question: string; exclusive: false } }

export const PLAYER_MOVES: { move: PlayerMove; label: string }[] = [
  { move: 'inspect', label: 'Inspect the ground in question' },
  { move: 'witness', label: 'Call a neighbour as witness' },
  { move: 'compromise', label: 'Propose they share it' },
  { move: 'press', label: 'Press for the plain truth' },
];

const nameOf = (c?: CharacterCard) => c ? [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'A neighbour' : 'A neighbour';
const lower = (t: string) => t.replace(/^./, m => m.toLowerCase()).replace(/\.$/, '');

export function openCouncil(d: Dispute): Council {
  const log: CouncilLine[] = [{ speakerId: d.askerId, kind: 'opinion', text: d.petition, round: 0 }];
  if (d.interjection && d.interjectorId) log.push({ speakerId: d.interjectorId, kind: 'opinion', text: d.interjection, round: 0, citation: d.evidence?.[0]?.citation, eventId: d.evidence?.[0]?.eventId });
  return { round: 0, log, lean: {}, used: {}, pledges: [] };
}

/** The order in which people speak after the player: petitioner first, then the interjector. */
export const speakersOf = (d: Dispute) => [d.askerId, ...(d.interjectorId ? [d.interjectorId] : [])];

/** Relevant episodes and tangible stakes only; an unrelated belief is never evidence. */
export function groundsFor(s: AmnesiacState, c: CharacterCard, d: Dispute, rivalId?: string): ObjectionGround[] {
  const otherId = rivalId ?? (c.id === d.askerId ? d.interjectorId : d.askerId);
  return objectionGrounds(s, c, d.question.text, s.characters.find(x => x.id === otherId));
}

const COUNTER: Record<Thinker, string> = {
  socrates: 'What do you think fairness means here — and would {other} say the same?',
  hume: 'Have you seen with your own eyes what {other} claims, or only heard it?',
  kant: 'Could you rule this way for everyone in the settlement, or only for {other}?',
  spinoza: 'Do you know what drives {other} to want this, all the way down?',
  james: 'Whatever you decide, will it work come the lean season?',
  leibniz: 'Have you asked what this ruling makes room for afterwards?',
};

/** One full round: the player's move, then every participant takes a turn. Never mutates the saved world. */
export function councilRound(s: AmnesiacState, d: Dispute, council: Council, move: PlayerMove, said = '', toId?: string): Council {
  const round = council.round + 1;
  const speakers = speakersOf(d);
  const playerText = move === 'ask' ? `You ask ${toId ? nameOf(s.characters.find(c => c.id === toId)) : 'the council'}: “${said.trim()}”`
    : `You ${(PLAYER_MOVES.find(m => m.move === move)?.label ?? move).toLowerCase()}.${said.trim() ? ` “${said.trim()}”` : ''}`;
  const log: CouncilLine[] = [...council.log, { speakerId: PLAYER_ID, kind: 'player', text: playerText, round }];
  const lean = { ...council.lean }, used = { ...council.used }, pledges = [...council.pledges];
  const conversations = { ...(council.conversations ?? {}) };
  speakers.forEach((id, i) => {
    const c = s.characters.find(x => x.id === id);
    if (!c) return;
    if (move === 'ask' && toId && toId !== id) return;
    const rivalId = speakers[1 - i];
    const addressed = !toId || toId === id;
    const pool = groundsFor(s, c, d, rivalId);
    const seen = used[id] ?? pool.filter(g => council.log.some(l => l.speakerId === id && l.round === 0 && l.text.includes(g.text))).map(g => g.key);
    const fresh = pool.filter(g => !seen.includes(g.key));
    const previousGround = council.log.filter(l => l.speakerId === id).at(-1)?.grounds;
    const candidates = fresh.length ? fresh : pool.filter(g => g.key !== previousGround);
    const ground = candidates[0] ?? pool[0];
    if (!ground) return;
    used[id] = fresh.length ? [...seen, ground.key] : [ground.key];
    // Grievance or pressure turns words into deeds; every third round they question the player back.
    const h = hash(`${d.questionId}:${id}:${round}`);
    const acts = move === 'press' || move === 'compromise' || (grievance(c) > 1 && round % 2 === 0) || h % 4 === 0;
    const asks = !acts && round % 3 === 0;
    const who = nameOf(c);
    // A direct question gets a direct answer from the person's own life, not a recited argument.
    if (move === 'ask' && said.trim() && addressed) {
      const inquiry = councilInquiry(s, c, d, said, conversations[id]);
      if (inquiry) {
        const prev = conversations[id];
        conversations[id] = { ...prev, asked: said, reply: inquiry.body, turns: (prev?.turns ?? 0) + 1, recent: [...(prev?.recent ?? []), inquiry.body].slice(-24), attention: inquiry.context,
          fact: inquiry.step && inquiry.context.certainty !== 'unknown' ? { topic: 'case', claim: inquiry.step.claim, source: inquiry.step.certainty === 'observed' ? 'observed' : inquiry.step.certainty === 'reported' ? 'heard' : 'interpretation', cite: inquiry.step.cite } : undefined };
        const citation = inquiry.step?.cite ? pool.find(g => g.citation?.cite === inquiry.step?.cite)?.citation : undefined;
        log.push({ speakerId: id, kind: 'opinion', round, grounds: inquiry.step?.id, text: `${who}: “${inquiry.body}”`, citation, eventId: inquiry.step?.eventId });
        return;
      }
      const result = rubricReply(s, c, said, undefined, conversations[id], councilContext(d));
      conversations[id] = result.memory;
      const w = result.memory.warning;
      log.push({ speakerId: id, kind: result.memory.social?.move?.awaiting ? 'question' : 'opinion', round, grounds: ground.key, text: result.reply, ...(w ? { warning: `Divergent sense: by “${w.word}” this speaker means ${w.speakerMeaning}; elsewhere it means ${w.otherMeaning}.` } : {}) });
      return; // A direct answer is the whole turn; never append an unrelated argument or deed.
    }
    if (move === 'ask' && !addressed) {
      const heard = conversations[toId ?? ''];
      const known = [...lifeOf(c).stories ?? []].find(story => story.fromId === toId);
      const source = known ? `I heard ${nameOf(s.characters.find(x => x.id === toId))} tell ${lower(known.tenet)}; I ${known.held === 'doubts' ? 'doubted it' : 'took part of it seriously'}.` : heard?.fact ? `I heard the answer about ${heard.fact.topic}, but I have no independent evidence for it.` : `I will let ${nameOf(s.characters.find(x => x.id === toId))} answer for their own experience.`;
      log.push({ speakerId: id, kind: 'opinion', round, grounds: ground.key, text: `${who}: “${source}”` });
      return;
    }
    if (acts) {
      const deed = councilProposal(c, ground);
      const yields = move === 'compromise' && bondOf(c, PLAYER_ID) >= 0;
      if (yields && !pledges.includes(`${who} ${deed}`)) pledges.push(`${who} ${deed}`);
      lean[id] = (lean[id] ?? 0) + (yields ? -1 : 1);
      log.push({ speakerId: id, kind: 'action', round, grounds: ground.key, citation: ground.citation, eventId: ground.eventId, text: `${who} ${deed}. “${ground.text}”`.replace(/\s+/g, ' ') });
    } else if (asks) {
      const other = nameOf(s.characters.find(x => x.id === rivalId));
      const q = ground.eventId ? `What in the evidence from ${ground.text.match(/year \d+/)?.[0] ?? 'that year'} would justify the claim in “${d.question.text.replace(/^(At|Concerning) [^:]+:\s*/, '')}”?` : (rivalId ? COUNTER[thinkerOf(c)] : 'What evidence would settle this claim?').replace('{other}', other);
      log.push({ speakerId: id, kind: 'question', round, grounds: ground.key, citation: ground.citation, eventId: ground.eventId, text: `${who} asks: “${q}”`.replace(/\s+/g, ' ') });
    } else {
      lean[id] = (lean[id] ?? 0) + (ground.weight >= 3 ? 1 : 0);
      log.push({ speakerId: id, kind: 'opinion', round, grounds: ground.key, citation: ground.citation, eventId: ground.eventId, text: `${who}: “${ground.text}”`.replace(/\s+/g, ' ') });
    }
  });
  return { ...council, round, log, lean, used, pledges, conversations };
}

/** How firmly a speaker holds their claim: positive digs in, negative is ready to yield. */
export const firmness = (council: Council, id: string) => council.lean[id] ?? 0;

/** The council's record as one journal entry, so the exchange is remembered whatever is decided. */
export function councilRecord(s: AmnesiacState, d: Dispute, council: Council, adjourned: boolean): JournalEntry {
  const name = (id: string) => id === PLAYER_ID ? 'You' : nameOf(s.characters.find(c => c.id === id));
  const text = council.log.filter(l => l.round > 0).map(l => l.kind === 'player' ? l.text : `${l.text}`).join('\n')
    + (council.log.some(l => l.citation) ? `\n\nEvidence: ${[...new Set(council.log.flatMap(l => l.citation ? [l.citation.cite] : []))].join('; ')}` : '')
    + (council.pledges.length ? `\n\nPledged: ${council.pledges.join('; ')}.` : '')
    + (council.jurisdiction ? `\n\nScholar's demarcation: ${council.jurisdiction.regime} for “${council.jurisdiction.question}”; other registers remain heard.` : '')
    + (adjourned ? `\n\nThe council adjourns without a ruling; ${name(d.askerId)}'s question stays open.` : '');
  return { chapter: s.chapter, phase: s.phase, heading: `Council in session — round ${council.round}`, text, citation: { ...d.question.citation, note: 'Council deliberation' }, tick: s.world?.ticks ?? 0 };
}

/** Leaving without a ruling: the question stays open, but both speakers remember being heard. */
export function rememberCouncil(s: AmnesiacState, d: Dispute, council: Council): AmnesiacState {
  const characters = s.characters.map(c => {
    const conversation = council.conversations?.[c.id];
    if (!conversation) return c;
    return { ...c, recollections: [...(c.recollections ?? []), { withId: PLAYER_ID, tick: s.world?.ticks ?? 0, cite: d.question.citation.cite, stance: 'asked' as const, conversation, text: `Discussed ${conversation.fact?.topic ?? 'an unresolved question'} with the stranger in council.` }].slice(-6) };
  });
  return { ...s, characters };
}

export function adjournCouncil(s: AmnesiacState, d: Dispute, council: Council): AmnesiacState {
  if (!council.round) return s;
  s = rememberCouncil(s, d, council);
  const tick = s.world?.ticks ?? 0;
  const characters = s.characters.map(c => speakersOf(d).includes(c.id)
    ? { ...c, recollections: [...(c.recollections ?? []), { withId: PLAYER_ID, tick, cite: d.question.citation.cite, stance: 'asked' as const, text: `The stranger heard us out for ${council.round} round${council.round > 1 ? 's' : ''} but left the matter open.` }].slice(-6) }
    : c);
  const recorded = { ...s, characters, journal: [...s.journal, councilRecord(s, d, council, true)] };
  const firm = speakersOf(d).filter(id => firmness(council, id) > 0);
  if (!firm.length || !d.interjectorId) return recorded;
  const actorId = firm.sort((a, b) => firmness(council, b) - firmness(council, a))[0];
  return actorId ? applySelfHelp(recorded, d, actorId, true) : recorded;
}
