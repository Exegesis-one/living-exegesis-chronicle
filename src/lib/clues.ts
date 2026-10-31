// Conversational clues: the visit offers sentence beginnings drawn from what is strange or
// unresolved about this particular resident — a childhood quirk, an event they witnessed, a bitter
// neighbour, a hungry store, an object they carry. Each clue fixes the speech act (so the reply
// engine never guesses intent) and leaves the player to finish the sentence. Pure; nothing saved.
import { characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import { incidentsOf, neighbourhoodOf, ambitionOf } from './upbringing';
import { activityOf } from './pastime';
import { ownedItems } from './inventory';
import { lifeOf } from './livelihood';
import { PLAYER_ID } from './dispute';
import { ledgerOf } from './events';
import { bodilyClaim } from './bodily-beliefs';
import { eventQuestion } from './world-facts';
import { heldGriefForms } from './counterform-speech';
import { refugeInPassing, refugeQuestion } from './refugia-speech';

export type ClueKind = 'quirk' | 'event' | 'neighbour' | 'want' | 'grievance' | 'object' | 'ambition' | 'company' | 'work' | 'saying';
export interface Clue { id: string; kind: ClueKind; label: string; stem: string; endings: string[]; weight: number }

const hash = (t: string) => { let h = 2166136261; for (const ch of t) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };

/** All candidate clues for one resident, strongest anomaly first. */
export function cluesFor(s: AmnesiacState, c: CharacterCard): Clue[] {
  const out: Clue[] = [];
  const refuge = refugeInPassing(s, c);
  if (refuge) out.push({ id: `refuge:${refuge.id}`, kind: 'saying', label: refuge.medium === 'sound' ? 'A kept refrain' : refuge.medium === 'household' ? 'A household saying' : 'A workshop habit', stem: refugeQuestion(refuge).replace(/\?$/, ''), endings: ['?'], weight: 10 });
  const grief = heldGriefForms(s, c)[0];
  if (grief) out.push({ id: `saying:${grief.id}`, kind: 'saying', label: 'A saying kept here', stem: 'What saying do people keep here', endings: ['?', ' when carrying grief?'], weight: 9 });
  const life = lifeOf(c), act = activityOf(s, c);
  const quirk = incidentsOf(s, c).at(-1)?.quirk;
  if (quirk) out.push({ id: 'quirk', kind: 'quirk', label: 'A strange habit', stem: `Why do you ${bodilyClaim(quirk.split(/,| and /)[0] ?? quirk).replace(/^I /, '').replace(/\bI\b/g, 'you').replace(/\bmy\b/g, 'your')}`, endings: ['?', ' — what happened to you?'], weight: 7 });
  const ev = [...ledgerOf(s)].reverse().find(e => e.witnesses?.includes(c.id) || (e.settlementId && e.settlementId === c.communityId && e.kind !== 'founding'));
  if (ev) out.push({ id: `event:${ev.id}`, kind: 'event', label: 'Something that happened', stem: eventQuestion(ev).replace(/ happen\?$/, ''), endings: [' happen?', ' — what explains it?'], weight: ev.witnesses?.includes(c.id) ? 8 : 5 });
  const sour = neighbourhoodOf(s, c).filter(m => m.tone === 'bitter' || m.tone === 'wary').sort((a, b) => b.count - a.count)[0];
  const other = sour && s.characters.find(x => x.id === sour.otherId);
  if (other) out.push({ id: `neighbour:${other.id}`, kind: 'neighbour', label: 'A sour neighbour', stem: `What lies between you and ${characterName(other, 0)}`, endings: ['?', ' — what did they do?'], weight: sour.tone === 'bitter' ? 7 : 5 });
  if (life.food <= 1) out.push({ id: 'want', kind: 'want', label: 'An empty store', stem: 'Your stores look thin', endings: [' — what will you eat this winter?', ' — who took the rest?'], weight: 6 });
  const g = s.world?.communities.find(x => x.id === c.communityId);
  if ((g?.resentment ?? 0) >= 4) out.push({ id: 'grievance', kind: 'grievance', label: 'A mood in the lanes', stem: `There is something off about ${g?.name ?? 'this place'}`, endings: [' — who takes the share?', ' — what are people afraid of?'], weight: 4 + Math.min(4, (g?.resentment ?? 0) >> 1) });
  const item = ownedItems(s, { kind: 'character', id: c.id })[0];
  if (item) out.push({ id: `object:${item.id}`, kind: 'object', label: 'Something they carry', stem: `Where did you get the ${item.name.toLowerCase()}`, endings: ['?', ' — would you part with it?'], weight: 3 });
  const aim = ambitionOf(s, c);
  if (aim) out.push({ id: 'ambition', kind: 'ambition', label: 'A young ambition', stem: `What would it take for you to become a ${aim.aim}`, endings: ['?'], weight: 5 });
  out.push(c.companion
    ? { id: 'company', kind: 'company', label: 'Your companion', stem: 'Where should we go next', endings: ['?', ' — somewhere you know?'], weight: 4 }
    : { id: 'company', kind: 'company', label: 'Ask them along', stem: 'Will you come with me', endings: ['?', ' past the border?'], weight: (c.bonds?.[PLAYER_ID] ?? 0) > 0 ? 4 : 2 });
  out.push({ id: 'work', kind: 'work', label: act.doing, stem: 'How do you do your work', endings: ['?', ' — who taught you?'], weight: 2 });
  return out;
}

/** Up to four distinct clues for this visit turn; rotates by turn so the same lure does not sit forever. */
export function cluesNow(s: AmnesiacState, c: CharacterCard, turn = 0, spent: string[] = []): Clue[] {
  const all = cluesFor(s, c).filter(x => !spent.includes(x.id));
  return all.map(x => ({ x, k: x.weight * 10 + ((hash(`${c.id}:${x.id}:${turn}`) >>> 0) % 7) }))
    .sort((a, b) => b.k - a.k).slice(0, 4).map(r => r.x);
}
