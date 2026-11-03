// Counterforms: the anti-calcifying replicator. People who suffer a structure author forms that outlive it.
// Pure and deterministic. Only the creation is saved; fossilization (habit → tradition → rite) and the
// living explanation are derived at read time from age and surviving witnesses, because forms
// transmit more easily than reasons. Residents only know the current layer; the ledger keeps the why.
import type { AmnesiacState, Community, CharacterCard } from './amnesiac';
import { characterName, chronicleYear } from './amnesiac';
import { hash } from './library';
import { capacitiesOf } from './niche';
import { kinAge } from './kinship';
import { ensureKnowledge, renderReplicator, MAX_POSITIONS, type CulturalReplicator, type CounterformReplicator } from './replicators';
import { functionalProfile } from './functional-niches';
import { SENSORY_MEDIA, type SensoryMedium } from './apparatus-types';
import type { WorldEvent } from './events';

export const COUNTERFORM_TICKS = 48;
export const COUNTERFORM_CAP = 12;
/** Ticks after which a form is a habit even while its reason is remembered. */
export const HABIT_AGE = 96;
/** Ticks after which a reasonless form is kept as a rite. */
export const RITE_AGE = 192;
const WOUNDS: WorldEvent['kind'][] = ['raid', 'crime', 'dispute', 'ruling', 'death', 'flood', 'blight', 'wreck'];
export type CounterformSpecies = 'grief' | 'prestige';
export type CounterformStage = 'counterform' | 'habit' | 'tradition' | 'rite';
export interface CounterformPayload { species: CounterformSpecies; mode: string; medium: SensoryMedium; incidentEventId?: string; targetNodeId?: string; subject: string; tensionRelease: number; prestigeDrag: number }

/** Each medium shapes its mockery: scent cultures mock by smell, archives by marginalia. */
const MODES: Record<SensoryMedium, { prestige: string; rite: string }> = {
  scent: { prestige: 'false fragrance', rite: 'Rite of the Mixed Smoke' },
  sound: { prestige: 'mock lament', rite: 'Rite of the Low Chant' },
  aerial: { prestige: 'toad kite', rite: 'Rite of the Weighted Kite' },
  inscription: { prestige: 'marginal ancestor', rite: 'Rite of the Added Name' },
  water: { prestige: 'puddle divination', rite: 'Rite of the Ditch Reading' },
  mechanical: { prestige: 'clockwork mime', rite: 'Rite of the Stiff Walk' },
};
const living = (s: AmnesiacState, g: Community) => s.characters.filter(c => g.residents.includes(c.id) && c.diedAt === undefined);
const topMedium = (s: AmnesiacState, g: Community): SensoryMedium => { const m = functionalProfile(s, g).media; return [...SENSORY_MEDIA].sort((a, b) => m[b] - m[a] || a.localeCompare(b))[0] ?? 'sound'; };
const holders = (s: AmnesiacState, id: string) => s.characters.filter(c => c.diedAt === undefined && (c.cultural?.positions[id]?.adoption ?? 0) > 0.1);
const counterforms = (s: AmnesiacState) => (s.world?.knowledge?.nodes ?? []).filter((n): n is CounterformReplicator => n.domain === 'counterform');

/** Grief path: a recorded wound whose living witness has no force to answer it. */
function griefCandidate(s: AmnesiacState, g: Community, tick: number) {
  const used = new Set(counterforms(s).map(n => n.payload.incidentEventId));
  const people = living(s, g);
  for (const e of [...(s.world?.events ?? [])].reverse()) {
    if (e.settlementId !== g.id || !WOUNDS.includes(e.kind) || used.has(e.id) || (e.tick ?? tick) > tick || tick - (e.tick ?? tick) > 96) continue;
    const sufferers = people.filter(c => e.witnesses?.includes(c.id) && (!e.arbitration?.winnerId || e.arbitration.winnerId !== c.id));
    const author = sufferers.sort((a, b) => capacitiesOf(b).plasticity - capacitiesOf(a).plasticity || a.id.localeCompare(b.id))[0];
    if (author) return { e, author };
  }
  return undefined;
}
/** Prestige path: a widely-held, self-important replicator invites someone who barely believes it. */
function prestigeCandidate(s: AmnesiacState, g: Community) {
  const mocked = new Set(counterforms(s).map(n => n.payload.targetNodeId));
  const people = living(s, g);
  const target = (s.world?.knowledge?.nodes ?? []).filter(n => n.communityId === g.id && n.domain !== 'counterform' && n.domain !== 'lexicon' && n.extinctAt === undefined && !mocked.has(n.id) && n.prestige >= 0.3)
    .map(n => ({ n, held: people.filter(c => (c.cultural?.positions[n.id]?.adoption ?? 0) > 0.1).length }))
    .filter(x => x.held >= 3).sort((a, b) => b.n.prestige * b.held - a.n.prestige * a.held || a.n.id.localeCompare(b.n.id))[0]?.n;
  if (!target) return undefined;
  const author = people.filter(c => (c.cultural?.positions[target.id]?.adoption ?? 0) < 0.5)
    .sort((a, b) => (capacitiesOf(b).cunning - capacitiesOf(b).scruple) - (capacitiesOf(a).cunning - capacitiesOf(a).scruple) || a.id.localeCompare(b.id))[0];
  return author ? { target, author } : undefined;
}
function subjectOf(s: AmnesiacState, n: CulturalReplicator) { return n.domain === 'apparatus' ? n.payload.name : renderReplicator(s, n).split(/[.:;]/)[0]?.slice(0, 60) ?? n.domain; }

/** Small communities metabolise wounds; large ones mock their towers. */
export function growCounterforms(input: AmnesiacState): AmnesiacState {
  if (!input.world || input.world.ticks === 0 || input.world.ticks % COUNTERFORM_TICKS !== 0) return input;
  let s = ensureKnowledge(input); const tick = input.world.ticks;
  for (const original of input.world.communities) {
    const g = s.world?.communities.find(x => x.id === original.id); const graph = s.world?.knowledge;
    if (!g || !graph || counterforms(s).filter(n => n.communityId === g.id).length >= COUNTERFORM_CAP) continue;
    const large = living(s, g).length >= 8;
    const grief = griefCandidate(s, g, tick), prestige = large || !grief ? prestigeCandidate(s, g) : undefined;
    if (!grief && !prestige) continue;
    const medium = topMedium(s, g);
    let node: CounterformReplicator | undefined; let co: CharacterCard[] = [];
    if (prestige) {
      const { target, author } = prestige; const id = `cf-p-${target.id}`;
      if (graph.nodes.some(n => n.id === id)) continue;
      const drag = Math.round((0.1 + (hash(id) % 30) / 100) * 1000) / 1000;
      node = { id, familyId: id, domain: 'counterform', origin: target.origin, originPersonId: author.id, contributorId: author.id, communityId: g.id, parentIds: [target.id], tick, generation: target.generation + 1, fidelity: 0.6, prestige: 0.1, salience: 0.7,
        payload: { species: 'prestige', mode: MODES[medium].prestige, medium, targetNodeId: target.id, subject: subjectOf(s, target), tensionRelease: 0.2, prestigeDrag: drag } };
      co = holders(s, target.id).filter(c => c.id !== author.id && g.residents.includes(c.id)).slice(0, 3);
      // The mocked replicator keeps its record but loses some aura, once.
      s = { ...s, world: { ...s.world!, knowledge: { ...graph, nodes: graph.nodes.map(n => n.id === target.id ? { ...n, prestige: Math.max(0, Math.round((n.prestige - drag) * 1000) / 1000) } : n) } } };
    } else if (grief) {
      const { e, author } = grief; const id = `cf-g-${e.id}`;
      if (graph.nodes.some(n => n.id === id)) continue;
      node = { id, familyId: id, domain: 'counterform', origin: { kind: 'event', eventId: e.id }, originPersonId: author.id, contributorId: author.id, communityId: g.id, parentIds: [], tick, generation: 0, fidelity: 0.95, prestige: 0.05, salience: 0.8,
        payload: { species: 'grief', mode: 'exact inhabitation', medium, incidentEventId: e.id, subject: `the ${e.kind} of year ${e.year}`, tensionRelease: 0.4, prestigeDrag: 0 } };
      co = living(s, g).filter(c => c.id !== author.id && e.witnesses?.includes(c.id)).slice(0, 3);
    }
    if (!node || !s.world?.knowledge) continue;
    const added = node;
    s = { ...s, world: { ...s.world, knowledge: { ...s.world.knowledge, nodes: [...s.world.knowledge.nodes, added] } },
      characters: s.characters.map(c => {
        const isAuthor = c.id === added.contributorId, isCo = co.some(x => x.id === c.id);
        if (!isAuthor && !isCo) return c;
        const positions = { ...c.cultural?.positions, [added.id]: { attention: 0.9, adoption: isAuthor ? 0.9 : 0.6, rejection: 0, tick, ...(isAuthor ? {} : { fromId: added.contributorId }) } };
        const kept = Object.entries(positions).sort((a, b) => Number(b[0] === added.id) - Number(a[0] === added.id) || b[1].adoption - a[1].adoption).slice(0, MAX_POSITIONS);
        return { ...c, cultural: { ...c.cultural, positions: Object.fromEntries(kept) } };
      }) };
  }
  return s;
}

/** Age at which a living witness has stepped back from keeping the reason; the form passes to the young. */
export const ELDER_AGE = 55;
/** Living, non-elder people who still hold the reason: witnesses of the wound, or the author. */
export function reasonKeepers(s: AmnesiacState, n: CounterformReplicator): CharacterCard[] {
  const e = n.payload.incidentEventId ? s.world?.events?.find(x => x.id === n.payload.incidentEventId) : undefined;
  return s.characters.filter(c => c.diedAt === undefined && kinAge(c, s) < ELDER_AGE && (c.id === n.contributorId || !!e?.witnesses?.includes(c.id)));
}
export function stageOf(s: AmnesiacState, n: CounterformReplicator): CounterformStage {
  const age = (s.world?.ticks ?? n.tick) - n.tick, keepers = reasonKeepers(s, n).length;
  if (keepers) return age >= HABIT_AGE ? 'habit' : 'counterform';
  // A wound authored by elders cannot be an ancient custom on the day it happens.
  if (age < HABIT_AGE) return 'counterform';
  return age >= RITE_AGE ? 'rite' : 'tradition';
}
/** What the living say it means: their best retroactive reading, never the ledger's reason. */
export function livingMeaning(s: AmnesiacState, n: CounterformReplicator): string {
  const stage = stageOf(s, n);
  if (stage === 'counterform' || stage === 'habit') return n.payload.species === 'grief' ? `Performed exactly, so ${n.payload.subject} can be held together rather than alone.` : `Done to take the aura off ${n.payload.subject}.`;
  const myth = (s.world?.knowledge?.nodes ?? []).filter(x => x.communityId === n.communityId && x.domain === 'etiology' && x.extinctAt === undefined).sort((a, b) => b.salience - a.salience || a.id.localeCompare(b.id))[0];
  const why = myth ? `it answers ${renderReplicator(s, myth).split(':')[0]?.toLowerCase()}` : 'it has always been kept';
  return stage === 'rite' ? `The ${MODES[n.payload.medium].rite} is owed; the keepers say ${why}. To skip it is impious.` : `Kept because the elders kept it; some say ${why}.`;
}
export function displayName(s: AmnesiacState, n: CounterformReplicator) {
  const stage = stageOf(s, n);
  if (stage === 'rite') return MODES[n.payload.medium].rite;
  if (stage === 'tradition') return `the custom of the ${n.payload.mode}`;
  return n.payload.species === 'grief' ? `the inhabitation of ${n.payload.subject}` : `the ${n.payload.mode} of ${n.payload.subject}`;
}
export interface Stratum { label: string; year: number | undefined; text: string; missing?: boolean }
/** Semiotic archaeology: current meaning down to the wound, with an honest gap where nothing was recorded. */
export function excavate(s: AmnesiacState, n: CounterformReplicator): Stratum[] {
  const stage = stageOf(s, n), born = chronicleYear(n.tick);
  const author = s.characters.find(c => c.id === n.contributorId);
  const out: Stratum[] = [{ label: `Current form · ${stage}`, year: chronicleYear(s.world?.ticks ?? n.tick), text: livingMeaning(s, n) }];
  if (stage === 'rite' || stage === 'tradition') out.push({ label: 'Folk habit', year: chronicleYear(n.tick + HABIT_AGE), text: `Repeated after the reason's keepers had gone.` });
  out.push({ label: `Origin · ${n.payload.species} counterform`, year: born, text: `${author ? characterName(author, 0) : 'An unrecorded author'} made the ${n.payload.mode} of ${n.payload.subject}.` });
  const incident = n.payload.incidentEventId ? s.world?.events?.find(e => e.id === n.payload.incidentEventId) : undefined;
  const target = n.payload.targetNodeId ? s.world?.knowledge?.nodes.find(x => x.id === n.payload.targetNodeId) : undefined;
  if (incident) out.push({ label: 'Recorded wound', year: incident.year, text: incident.text });
  else if (target) out.push({ label: 'Mocked authority', year: chronicleYear(target.tick), text: renderReplicator(s, target) });
  else out.push({ label: 'Unrecorded', year: undefined, text: 'The ledger holds no earlier cause.', missing: true });
  return out;
}
