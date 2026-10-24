import { hash, type Motif } from './library';
import type { AmnesiacState, CharacterCard, Citation, JournalEntry } from './amnesiac';
import type { ResidentQuestion } from './social';

/** What a person remembers of an exchange; it shapes how they speak and act later. */
export interface Recollection { text: string; withId: string; tick: number; cite: string; stance: 'favoured' | 'denied' | 'deferred' | 'asked' }
export interface Ruling { text: string; stance: Stance; motifs: Motif[]; tick: number; by: string; citation: Citation }
export type Stance = 'asker' | 'interjector' | 'common';
export const PLAYER_ID = 'player';
export const NEIGHBOURS_ID = 'neighbours';
export const MAX_RECOLLECTIONS = 6;

/** Each dispute has at most two speakers, who speak in turn before anyone decides. */
export interface Dispute {
  communityId: string; askerId: string; questionId: string; interjectorId?: string;
  question: ResidentQuestion; petition: string; interjection?: string;
  options: { stance: Stance; label: string }[];
}

const nameOf = (c?: CharacterCard) => c ? [...c.entries].reverse().find(e => e.field === 'Name')?.value ?? 'A neighbour' : 'A neighbour';
const tradeOf = (c?: CharacterCard) => c?.entries.find(e => e.field === 'Occupation')?.value ?? '';
const concernOf = (q: ResidentQuestion) => q.text.replace(/^(At|Concerning) [^:]+:\s*/, '');

/** A trade's stake: the thing it speaks for when someone else's claim touches it. */
const STAKE: Record<string, string> = {
  'net mender': 'commons', fisher: 'commons', 'well digger': 'commons', 'harbour master': 'commons', miller: 'commons',
  'provision keeper': 'stores', baker: 'stores', forager: 'stores',
  woodcutter: 'land', woodworker: 'land', mason: 'land', 'clay gatherer': 'land', herder: 'land',
  copyist: 'records', chronicler: 'records', reeve: 'records', bailiff: 'records', 'toll warden': 'records',
  healer: 'care', chandler: 'care', weaver: 'care',
  smith: 'fire', 'charcoal burner': 'fire', potter: 'fire', tanner: 'fire',
};
const stakeOf = (c?: CharacterCard) => STAKE[tradeOf(c).toLowerCase()] ?? 'stores';
const OBJECTIONS: Record<string, string[]> = {
  commons: ['Water and catch belong to everyone who lives along them, not to whoever asks first.', 'If one household is given this, the shore will be fenced by spring.'],
  stores: ['If every household keeps its own, who fills the common store when the season fails?', 'Whatever is decided, the granary must not be the one that pays for it.'],
  land: ['Ground that is worked belongs to the hands that worked it.', 'Boundaries settled once should not be dug up again for one complaint.'],
  records: ['Whatever is decided here must be written down, or it will be argued again next year.', 'A ruling without a witness is only a rumour with a loud voice.'],
  care: ['Before anything is divided, who looks after those who cannot make a claim?', 'Settle it however you like, but not at the expense of the sick and the old.'],
  fire: ['Without fuel and iron there is no craft at all; the forge must be weighed in this too.', 'Every quarrel here ends at my door asking for tools. Think of that first.'],
};
export const FRONTIER_TRADES = ['forager', 'woodcutter', 'herder', 'fisher', 'clay gatherer', 'charcoal burner', 'net mender'];

export const bondOf = (c: CharacterCard | undefined, otherId: string) => c?.bonds?.[otherId] ?? 0;
/** Total felt injustice: denied rulings and soured bonds make a person ready to leave. */
export function grievance(c: CharacterCard) {
  return Object.values(c.bonds ?? {}).reduce((n, v) => n + Math.max(0, -v), 0) + (c.recollections ?? []).filter(r => r.stance === 'denied').length;
}

/** The single most affected neighbour: the target first, then shared concerns, opposed trades and old ties. */
export function interjectorFor(s: AmnesiacState, asker: CharacterCard, q: ResidentQuestion) {
  const community = s.world?.communities.find(g => g.id === asker.communityId);
  const pool = s.characters.filter(c => c.id !== asker.id && community?.residents.includes(c.id));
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
  const reason = asker.memory ? ` “Ever since ${asker.memory.text.replace(/^./, m => m.toLowerCase()).replace(/\.$/, '')}, I have wondered about this.”` : '';
  const petition = `${opener} “${concernOf(q)}”${reason}`;
  const other = interjectorFor(s, asker, q);
  let interjection: string | undefined;
  if (other) {
    const lines = OBJECTIONS[stakeOf(other)] ?? OBJECTIONS['stores']!;
    const line = lines[hash(q.id + other.id) % lines.length] ?? '';
    const tie = bondOf(other, asker.id);
    const lead = tie < 0 ? `“Again, ${who}?”` : tie > 0 ? `“I would stand with ${who} in part, but—”` : '';
    interjection = `${nameOf(other)}, ${tradeOf(other).toLowerCase() || 'neighbour'}, steps forward. ${lead} “${line}”`.replace(/\s+/g, ' ');
  }
  const community = s.world?.communities.find(g => g.id === asker.communityId);
  const options: Dispute['options'] = [{ stance: 'asker', label: `Uphold ${who}’s claim` }];
  if (other) options.push({ stance: 'interjector', label: `Side with ${nameOf(other)}` });
  options.push({ stance: 'common', label: `Leave it to the custom of ${community?.name ?? 'the settlement'}` });
  return { communityId: asker.communityId, askerId, questionId, ...(other ? { interjectorId: other.id } : {}), question: q, petition, ...(interjection ? { interjection } : {}), options };
}

function remember(c: CharacterCard, r: Recollection, bondWith: string, delta: number, gain: Motif[]): CharacterCard {
  const vector = { ...(c.motifVector ?? {}) };
  for (const m of new Set(gain)) vector[m] = (vector[m] ?? 0) + 1;
  return { ...c, motifVector: vector, recollections: [...(c.recollections ?? []), r].slice(-MAX_RECOLLECTIONS),
    bonds: delta ? { ...(c.bonds ?? {}), [bondWith]: (c.bonds?.[bondWith] ?? 0) + delta } : c.bonds ?? {} };
}

/** Applies a ruling once: removes the question, updates both speakers' bonds and memories, logs the precedent. */
export function resolveDispute(s: AmnesiacState, d: Dispute, stance: Stance, decree = '', by = PLAYER_ID): { state: AmnesiacState; reactions: string[] } {
  const asker = s.characters.find(c => c.id === d.askerId), other = s.characters.find(c => c.id === d.interjectorId);
  const community = s.world?.communities.find(g => g.id === d.communityId);
  if (!asker || !s.world || !community || !asker.questions?.some(q => q.id === d.questionId)) return { state: s, reactions: [] };
  const tick = s.world.ticks, judge = by === PLAYER_ID ? 'The stranger' : `The neighbours of ${community.name}`;
  const concern = concernOf(d.question), cite = d.question.citation.cite;
  const outcome = (c: CharacterCard, won: boolean | null): Recollection => ({ withId: by, tick, cite,
    stance: won === null ? 'deferred' : won ? 'favoured' : 'denied',
    text: won === null ? `${judge} left “${concern}” to custom.` : won ? `${judge} upheld my side on “${concern}”` : `${judge} ruled against me on “${concern}”` });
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
  return { state: { ...s, characters, world: { ...s.world, communities }, journal: [...s.journal, entry] }, reactions };
}

/** Neighbours settle an old question themselves, weighing concern, loyalties and precedent. */
export function settleAmongNeighbours(s: AmnesiacState, askerId: string, questionId: string): AmnesiacState {
  const d = openDispute(s, askerId, questionId);
  if (!d) return s;
  const asker = s.characters.find(c => c.id === askerId), other = s.characters.find(c => c.id === d.interjectorId);
  const community = s.world?.communities.find(g => g.id === d.communityId);
  const weight = (c: CharacterCard | undefined, stance: Stance) => !c ? -1 : d.question.motifs.reduce((n, m) => n + (c.motifVector?.[m] ?? 0), 0)
    + (community?.rulings ?? []).filter(r => r.stance === stance && r.motifs.some(m => d.question.motifs.includes(m))).length
    - grievance(c) * 0.5;
  const a = weight(asker, 'asker'), b = weight(other, 'interjector');
  const stance: Stance = Math.abs(a - b) < 1 ? 'common' : a > b ? 'asker' : 'interjector';
  return resolveDispute(s, d, stance, '', NEIGHBOURS_ID).state;
}

/** The player's own question: the resident answers from their trade, memory and what they hold against others. */
export function askOwnQuestion(s: AmnesiacState, residentId: string, asked: string): { state: AmnesiacState; reply: string } {
  const c = s.characters.find(x => x.id === residentId);
  if (!c || !asked.trim()) return { state: s, reply: '' };
  const who = nameOf(c), trade = tradeOf(c).toLowerCase() || 'neighbour';
  const rival = Object.entries(c.bonds ?? {}).filter(([id, v]) => v < 0 && id !== PLAYER_ID).sort((x, y) => x[1] - y[1])[0];
  const friend = Object.entries(c.bonds ?? {}).filter(([id, v]) => v > 0 && id !== PLAYER_ID).sort((x, y) => y[1] - x[1])[0];
  const lines = [
    /who|whom/i.test(asked) && rival ? `“Ask ${nameOf(s.characters.find(x => x.id === rival[0]))}; we have not agreed on much.”` : '',
    /why|reason/i.test(asked) && c.memory ? `“Because I remember ${c.memory.text.replace(/^./, m => m.toLowerCase()).replace(/\.$/, '')}.”` : '',
    /trust|friend|help/i.test(asked) && friend ? `“${nameOf(s.characters.find(x => x.id === friend[0]))} has stood by me.”` : '',
    c.recollections?.at(-1) ? `“Not long ago: ${c.recollections.at(-1)!.text}”` : '',
    `“As a ${trade}, I can only tell you what the work has taught me.”`,
  ].filter(Boolean);
  const reply = `${who} considers your question. ${lines.slice(0, 2).join(' ')}`;
  const tick = s.world?.ticks ?? 0;
  const cite = c.memory?.citation ?? c.entries[0]?.citation;
  const characters = s.characters.map(x => x.id === c.id ? remember(x, { withId: PLAYER_ID, tick, cite: cite?.cite ?? '', stance: 'asked', text: `The stranger asked me: “${asked.trim()}”` }, PLAYER_ID, 0, []) : x);
  const entry: JournalEntry = { chapter: s.chapter, phase: s.phase, heading: `You ask ${who}`, text: `“${asked.trim()}”\n\n${reply}`, citation: cite ? { ...cite, note: reply } : null, tick };
  return { state: { ...s, characters, journal: [...s.journal, entry] }, reply };
}
