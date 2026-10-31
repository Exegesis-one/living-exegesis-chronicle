// Atomic oral traditions: a community's crises in the ledger bind to a relational cluster and
// compress into a short spoken form (taboo, couplet or saying) whose words use only real local
// referents — the ledger event, its witnesses, the community's own finished buildings. Reasons decay
// faster than form: the cited cause fades first, then the historical detail, while the cluster's
// geometry stays. Pure and derived on demand; nothing is saved, so old books load unchanged.
import { hash } from './library';
import { characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import { ledgerOf, type EventKind, type WorldEvent } from './events';
import { CONCEPT_CLUSTERS } from './concept-clusters';

export type OralForm = 'taboo' | 'couplet' | 'saying';
/** fresh = full reason; blurred = reason without detail; bare = form alone, geometry retained. */
export type ReasonState = 'fresh' | 'blurred' | 'bare';
export interface OralTradition {
  id: string; communityId: string; eventId: string; year: number; clusterId: string;
  form: OralForm; words: string; reason: string; reasonState: ReasonState;
  /** Real referents the words are bound to. */
  placeName: string; witnessIds: string[];
}

const CRISIS: Partial<Record<EventKind, { cluster: string; form: OralForm }>> = {
  flood: { cluster: 'threshold-sanctuary', form: 'taboo' },
  wreck: { cluster: 'threshold-sanctuary', form: 'taboo' },
  blight: { cluster: 'gift-debt-release', form: 'saying' },
  death: { cluster: 'loss-mourning-continuance', form: 'couplet' },
  raid: { cluster: 'home-exile', form: 'taboo' },
  ruling: { cluster: 'authority-conscience', form: 'saying' },
  dispute: { cluster: 'authority-conscience', form: 'saying' },
  omen: { cluster: 'known-unknown', form: 'couplet' },
  harvest: { cluster: 'labor-achievement-decay', form: 'couplet' },
};

const WORDS: Record<string, (p: string) => string> = {
  'threshold-sanctuary': p => `Do not go down past the ${p} when the light is going.`,
  'gift-debt-release': p => `Leave a crust on the ${p} sill; what was lent comes back for it.`,
  'loss-mourning-continuance': p => `Low by the ${p}, softly said — one for the living, one for the dead.`,
  'home-exile': p => `Bar the ${p} door before the dark, and count the heads inside.`,
  'authority-conscience': p => `What is ruled at the ${p} is ruled; what is right is another matter.`,
  'known-unknown': p => `Sky turned strange above the ${p} — keep your questions in your mouth.`,
  'labor-achievement-decay': p => `Full the barn at the ${p} today, and lean the year that follows.`,
};

const lower = (t: string) => t.replace(/^./, x => x.toLowerCase()).replace(/\.$/, '');
const nowOf = (events: WorldEvent[]) => events.reduce((n, e) => Math.max(n, e.year), 0);

/** Oral traditions of one community, oldest first, each bound to a real ledger crisis. */
export function oralTraditions(s: AmnesiacState, communityId: string): OralTradition[] {
  const g = s.world?.communities.find(x => x.id === communityId);
  if (!g) return [];
  const events = ledgerOf(s);
  const now = nowOf(events);
  const buildings = (s.world?.buildings ?? []).filter(b => b.communityId === g.id && b.completedTick !== undefined);
  const crises = events.filter(e => e.settlementId === g.id && CRISIS[e.kind]);
  const out: OralTradition[] = [];
  const seen = new Set<string>();
  for (const e of crises) {
    const rule = CRISIS[e.kind]!;
    if (seen.has(rule.cluster) || !CONCEPT_CLUSTERS.some(c => c.id === rule.cluster)) continue; // one living form per geometry
    seen.add(rule.cluster);
    const h = hash(`${g.id}#oral#${e.id}`) >>> 0;
    const placeName = buildings.length ? buildings[h % buildings.length]!.name.replace(/^the /i, '').toLowerCase() : g.name;
    const age = now - e.year;
    const reasonState: ReasonState = age < 20 ? 'fresh' : age < 60 ? 'blurred' : 'bare';
    const reason = reasonState === 'fresh' ? `because in year ${e.year} ${lower(e.text)}`
      : reasonState === 'blurred' ? `because of what happened there in the old days`
      : `no one says why`;
    out.push({ id: `${g.id}:oral:${e.id}`, communityId: g.id, eventId: e.id, year: e.year, clusterId: rule.cluster,
      form: rule.form, words: WORDS[rule.cluster]!(placeName), reason, reasonState, placeName,
      witnessIds: (e.witnesses ?? []).filter(id => s.characters.some(c => c.id === id)) });
  }
  return out;
}

/** Traditions a person heard as a child: current in their community before they turned thirteen. */
export function traditionsHeard(s: AmnesiacState, c: CharacterCard, bornYear: number): OralTradition[] {
  if (!c.communityId) return [];
  return oralTraditions(s, c.communityId).filter(t => t.year <= bornYear + 12);
}

/** Who taught it: a real witness first, otherwise none (the form was simply in the air). */
export function teacherOf(s: AmnesiacState, t: OralTradition, learner: CharacterCard): CharacterCard | undefined {
  const id = t.witnessIds.find(id => id !== learner.id);
  return id ? s.characters.find(x => x.id === id) : undefined;
}

export const teacherName = (c: CharacterCard) => characterName(c, 0);
