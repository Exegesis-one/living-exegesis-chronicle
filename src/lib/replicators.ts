// Shared, typed cultural information. Prose is a projection, never the mutable genome.
import type { AmnesiacState, CharacterCard } from './amnesiac';
import { characterName } from './amnesiac';
import { ledgerOf } from './events';
import { lifeOf } from './livelihood';
import { culturalPressure } from './culture';
import { WORK_METHODS } from './work-method';
import { architectureOf } from './architecture-styles';
import { customAccount } from './superstition';
import type { ApparatusPayload } from './apparatus-types';
import { composeOral, realizeOral, type OralGeometry } from './oral-atoms';
import type { SchemaKind } from './schemas';
import { parseComposedTrade } from './composed-trades';
import { coinForState } from './lexicon-coinage';
import type { Channel } from './signal-channels';

export type ReplicatorDomain = 'technique' | 'lexicon' | 'precedent' | 'etiology' | 'ritual' | 'architecture' | 'apparatus' | 'counterform' | 'style' | 'doctrine';
export type Origin = { kind: 'event'; eventId: string } | { kind: 'work'; personId: string; entryIndex: number } | { kind: 'custom'; communityId: string; index: number } | { kind: 'building'; buildingId: string };
/** Physical carrier of an inscribed discursive unit; embodied domains never carry one. */
export type InscriptionCarrier = 'clay_tablet' | 'scraped_parchment' | 'rag_paper';
export type ReproductionMode = 'oral' | 'scribal' | 'xylograph' | 'movable_type';
export interface ManuscriptMedium { carrier?: InscriptionCarrier; mode: ReproductionMode; illuminated?: boolean }
interface ReplicatorBase { medium?: ManuscriptMedium; id: string; familyId: string; origin: Origin; originPersonId: string; communityId: string; parentIds: string[]; contributorId: string; fromId?: string; tick: number; generation: number; fidelity: number; prestige: number; salience: number; extinctAt?: number | undefined }
export interface TechniqueReplicator extends ReplicatorBase { domain: 'technique'; payload: { trade: string; methodIndex: number; steps: ('inspect' | 'prepare' | 'work' | 'test')[]; shortcut: number } }
export interface LexiconReplicator extends ReplicatorBase { domain: 'lexicon'; payload: { referent: string; phonemes: string[]; drift: number; /** Set for words coined by word-lineage.ts: the channel the units belong to, and the word this one began as a copy of. Absent on older saved words, whose phonemes are letters. */ channel?: Channel; parent?: string } }
export interface PrecedentReplicator extends ReplicatorBase { domain: 'precedent'; payload: { eventId: string; scope: 'parties' | 'households' | 'settlement' | 'strangers'; force: 'example' | 'obligation' } }
export interface EtiologyReplicator extends ReplicatorBase { domain: 'etiology'; payload: { eventId: string; cause: 'unknown' | 'conduct' | 'warning' | 'ancestral'; operator: 'account' | 'omission' | 'conventionalization' | 'rationalization' | 'importation'; anchorPersonId?: string; oral?: OralGeometry } }
export interface RitualReplicator extends ReplicatorBase { domain: 'ritual'; payload: { customIndex: number; communityId: string; participation: 'household' | 'craft' | 'neighbours'; frequency: 'occasion' | 'season' | 'daily'; binding?: { domain: 'technique' | 'etiology' | 'precedent'; nodeId: string } } }
export interface ArchitectureReplicator extends ReplicatorBase { domain: 'architecture'; payload: { buildingId: string; adaptation: 'original' | 'reuse-stock' | 'omit-finish' | 'hybrid'; communal: boolean; /** Community whose building form was crossed in through real contact (Mudéjar pattern). */ hybridOf?: string } }
export interface ApparatusReplicator extends ReplicatorBase { domain: 'apparatus'; payload: ApparatusPayload }
export interface CounterformReplicator extends ReplicatorBase { domain: 'counterform'; payload: import('./counterform').CounterformPayload }
/** Seriation (Dunnell): an ornament motif read from a real finished building; elaboration drifts by small steps. */
export interface StyleReplicator extends ReplicatorBase { domain: 'style'; payload: { motifId: string; elaboration: number; appliedTo?: { domain: 'technique' | 'architecture' | 'apparatus'; nodeId: string } } }
/** Epidemiology of representations (Sperber): a settled claim hardened from a long-held account; warrant uses the custom schema vocabulary. */
export interface DoctrineReplicator extends ReplicatorBase { domain: 'doctrine'; payload: { claim: string; warrant: SchemaKind; confidence: number; eventId: string; lexiconFamilyId?: string } }
export type CulturalReplicator = StyleReplicator | DoctrineReplicator | CounterformReplicator | ApparatusReplicator | TechniqueReplicator | LexiconReplicator | PrecedentReplicator | EtiologyReplicator | RitualReplicator | ArchitectureReplicator;
export interface CulturalPosition { attention: number; adoption: number; rejection: number; fromId?: string; tick: number }
export interface ResidentCulture { positions: Record<string, CulturalPosition>; horizonVersion?: 1 }
export interface WorldKnowledgeGraph { version: 1; nodes: CulturalReplicator[]; lastTick: number; scannedEvents: number }
export const ADOPTION_THRESHOLD = 0.1;
export const MAX_POSITIONS = 16;
export const MAX_VARIANTS_PER_FAMILY = 12;
export const CULTURAL_STEPS = 4;
export const RESIDENTS_PER_CULTURAL_STEP = 12;
export const unit = (n: number) => Math.max(0, Math.min(1, Math.round(n * 1000) / 1000));
export const tradeOf = (c: CharacterCard) => [...c.entries].reverse().find(e => e.field === 'Occupation')?.value.toLowerCase() ?? 'neighbour';
const graphIndexes = new WeakMap<CulturalReplicator[], Map<string, CulturalReplicator>>();
function graphIndex(nodes: CulturalReplicator[]) { let index = graphIndexes.get(nodes); if (!index) { index = new Map(nodes.map(n => [n.id, n])); graphIndexes.set(nodes, index); } return index; }
export function adoptedReplicators(s: AmnesiacState, c: CharacterCard) {
  const nodes = s.world?.knowledge?.nodes; if (!nodes) return [];
  const index = graphIndex(nodes);
  return Object.entries(c.cultural?.positions ?? {}).filter(([, p]) => p.adoption > ADOPTION_THRESHOLD).map(([id]) => index.get(id)).filter((n): n is CulturalReplicator => !!n && n.extinctAt === undefined)
    .sort((a, b) => (c.cultural?.positions[b.id]?.adoption ?? 0) * b.salience - (c.cultural?.positions[a.id]?.adoption ?? 0) * a.salience || a.id.localeCompare(b.id));
}
export function originDescription(s: AmnesiacState, n: CulturalReplicator) {
  const origin = n.origin;
  switch (origin.kind) {
    case 'event': { const e = ledgerOf(s).find(e => e.id === origin.eventId); return e ? `Year ${e.year}: ${e.text}` : 'The originating record is unavailable'; }
    case 'work': { const c = s.characters.find(c => c.id === origin.personId); return c ? `${characterName(c, 0)}’s recorded ${c.entries[origin.entryIndex]?.value ?? 'unavailable'} work` : 'The originating worker is unavailable'; }
    case 'custom': { const g = s.world?.communities.find(g => g.id === origin.communityId), c = g?.customs[origin.index]; return c ? `${c.text}${c.atomic ? ` ${customAccount(c.atomic, g?.atomic?.history).explanation}` : ''}` : 'The originating custom is unavailable'; }
    case 'building': return s.world?.buildings?.find(b => b.id === origin.buildingId)?.description ?? 'The originating building is unavailable';
  }
}
export function renderReplicator(s: AmnesiacState, n: CulturalReplicator): string {
  switch (n.domain) {
    case 'counterform': return n.payload.species === 'grief' ? `An exact inhabitation of ${n.payload.subject}, performed so it can be carried together.` : `The ${n.payload.mode} of ${n.payload.subject}, stripping its aura.`;
    case 'apparatus': return `${n.payload.name}: ${n.payload.process} ${n.payload.substance} through ${n.payload.medium} handling to address ${n.payload.niche.toLowerCase()}. ${n.payload.detail}.`;
    case 'technique': { const m = WORK_METHODS[n.payload.methodIndex]; return `In ${n.payload.trade} work, ${m?.action ?? 'work the stock'}${n.payload.steps.includes('inspect') ? ', checking the stock first' : ', without the first stock check'}${n.payload.steps.includes('test') ? ', then test the result' : ', leaving the final test aside'}.`; }
    case 'lexicon': return `“${n.payload.phonemes.join('')}” names ${n.payload.referent}.`;
    case 'precedent': return `${n.medium ? `Written on ${(n.medium.carrier ?? 'a page').replace(/_/g, ' ')}${n.medium.illuminated ? ' with decorated margins' : ''}: ` : 'Kept only in spoken memory: '}The decision of year ${ledgerOf(s).find(e => e.id === n.payload.eventId)?.year ?? '?'} is ${n.payload.force === 'example' ? 'an example' : 'held binding'} for ${n.payload.scope}.`;
    case 'etiology': { if (n.payload.oral) return realizeOral(n.payload.oral); const e = ledgerOf(s).find(e => e.id === n.payload.eventId); const causes = { unknown: 'its cause remains unknown', conduct: 'some attribute it to how people behaved', warning: 'some retell it as a warning', ancestral: 'some give it an ancestral meaning' }; const anchor = n.payload.anchorPersonId ? s.characters.find(c => c.id === n.payload.anchorPersonId) : undefined; return `The account of ${e?.kind ?? 'an unavailable event'} in year ${e?.year ?? '?'}: ${causes[n.payload.cause]}${anchor ? `, naming ${characterName(anchor, 0)} in the retelling` : ''}.`; }
    case 'ritual': { const bound = n.payload.binding ? graphIndex(s.world?.knowledge?.nodes ?? []).get(n.payload.binding.nodeId) : undefined; return `${originDescription(s, n)} Kept by ${n.payload.participation}, ${n.payload.frequency === 'occasion' ? 'on its original occasion' : n.payload.frequency === 'season' ? 'each season' : 'daily'}.${bound && bound.domain !== 'ritual' ? ` Joined to this practice: ${renderReplicator(s, bound)}${bound.domain === 'etiology' ? ' This association is a retelling, not a cause.' : ''}` : ''}`; }
    case 'architecture': { const b = s.world?.buildings?.find(b => b.id === n.payload.buildingId); return `The form of ${b?.name ?? 'a recorded building'}, ${n.payload.adaptation === 'original' ? 'following the original design' : n.payload.adaptation === 'hybrid' ? `crossed with the building ways of ${s.world?.communities.find(g => g.id === n.payload.hybridOf)?.name ?? 'a neighbouring place'}` : n.payload.adaptation === 'reuse-stock' ? 'adapted to reuse stock' : 'with its finishing omitted'}${n.payload.communal ? ', maintained together' : ', maintained by the household'}.`; }
    case 'style': { const b = n.origin.kind === 'building' ? s.world?.buildings?.find(b => b.id === (n.origin as { buildingId: string }).buildingId) : undefined; return `The ${n.payload.motifId.replace(/-/g, ' ')} ornament first seen on ${b?.name ?? 'a recorded building'}, worked ${n.payload.elaboration >= 0.66 ? 'richly' : n.payload.elaboration >= 0.33 ? 'plainly' : 'barely'}.`; }
    case 'doctrine': { const e = ledgerOf(s).find(e => e.id === n.payload.eventId); return `Held as settled: ${n.payload.claim}${e ? ` (hardened from the account of year ${e.year})` : ''}; ${n.payload.confidence >= 0.66 ? 'few doubt it' : n.payload.confidence >= 0.33 ? 'some doubt it' : 'many doubt it'}.`; }
  }
}
export function ancestryOf(s: AmnesiacState, node: CulturalReplicator): CulturalReplicator[] {
  const nodes = graphIndex(s.world?.knowledge?.nodes ?? []);
  const seen = new Set<string>(); const out: CulturalReplicator[] = [];
  const visit = (n: CulturalReplicator) => { if (seen.has(n.id)) return; seen.add(n.id); for (const id of n.parentIds) { const parent = nodes.get(id); if (parent) visit(parent); } out.push(n); };
  visit(node); return out;
}
/** Fitness follows actual material/social success, not salience disguised as truth. */
export function selectionPressure(s: AmnesiacState, c: CharacterCard, n: CulturalReplicator) {
  const source = s.characters.find(p => p.id === n.contributorId); const l = lifeOf(c); const sl = source ? lifeOf(source) : l;
  const economic = unit((sl.coins ?? 0) / 20 + Object.values(sl.stores).reduce<number>((a, b) => a + (b ?? 0), 0) / 40);
  const survival = unit(sl.food / 8);
  const political = unit(ledgerOf(s).filter(e => e.arbitration?.winnerId === n.contributorId).length / 8);
  const comfort = unit((6 - l.morale) / 6) * (n.domain === 'ritual' || n.domain === 'etiology' ? 1 : 0.2);
  const fit = n.domain === 'technique' ? (n.payload.trade === tradeOf(c) ? 1 : 0.1) : n.domain === 'architecture' ? 0.5 : 0.6;
  const narrative = n.domain === 'etiology' ? n.salience : 0.2;
  return { economic, survival, political, comfort, narrative, fitness: unit(0.1 + fit * 0.25 + economic * 0.15 + survival * 0.15 + political * 0.1 + comfort * 0.1 + n.prestige * 0.1 + narrative * 0.05) };
}
/** A shortcut saves stock but risks a failed batch; no magical yield from merely speaking. */
export function techniqueOutcome(n: CulturalReplicator | undefined, seed: number): { cost: number; goods: number } {
  if (n?.domain !== 'technique' || n.payload.shortcut === 0) return { cost: 3, goods: 1 };
  return { cost: 2, goods: seed % 5 < Math.min(3, n.payload.shortcut) ? 0 : 1 };
}
/** Adapt existing facts, not invented lore. Existing per-person archives remain lossless. */
export function ensureKnowledge(s: AmnesiacState): AmnesiacState {
  if (!s.world) return s;
  const nodes = [...(s.world.knowledge?.nodes ?? [])]; const ids = new Set(nodes.map(n => n.id));
  const chars = new Map(s.characters.map(c => [c.id, c])); const tick = s.world.ticks;
  const add = (n: CulturalReplicator, holders: string[]) => {
    if (ids.has(n.id)) return; ids.add(n.id); nodes.push(n);
    for (const id of holders) { const c = chars.get(id); if (!c || c.diedAt !== undefined) continue;
      const positions = { ...(c.cultural?.positions ?? {}), [n.id]: { attention: n.salience, adoption: 0.8, rejection: 0, tick } };
      const kept = Object.entries(positions).sort((a, b) => b[1].adoption - a[1].adoption || b[1].tick - a[1].tick).slice(0, MAX_POSITIONS);
      chars.set(id, { ...c, cultural: { ...c.cultural, positions: Object.fromEntries(kept) } });
    }
  };
  const base = (id: string, c: CharacterCard, origin: Origin, fidelity: number, salience: number): ReplicatorBase => ({ id, familyId: id, origin, originPersonId: c.id, contributorId: c.id, communityId: c.communityId ?? s.playerCommunityId ?? '', parentIds: [], tick, generation: 0, fidelity, salience, prestige: unit(0.2 + (lifeOf(c).coins ?? 0) / 50) });
  for (const c of s.characters.filter(c => c.diedAt === undefined && c.communityId)) {
    const index = c.entries.map(e => e.field).lastIndexOf('Occupation'); if (index < 0) continue;
    const trade = tradeOf(c); const origin: Origin = { kind: 'work', personId: c.id, entryIndex: index };
    const methodIndex = Math.max(0, WORK_METHODS.findIndex(m => m.matches.test(trade)));
    add({ ...base(`rep-work-${c.id}-${index}`, c, origin, 0.9, 0.25), domain: 'technique', payload: { trade, methodIndex, steps: ['inspect', 'prepare', 'work', 'test'], shortcut: 0 } }, [c.id]);
    // One shared term per local trade, COINED not drawn: word-lineage.ts starts it as a copy of the
    // community's most related word (or the people's first call) and lets it divide under contrast,
    // economy and carry. A trade with no real regime (authored/civic) still gets no entry yet.
    if (parseComposedTrade(trade)) {
      const wid = `rep-word-${c.communityId}-${trade}`;
      let word: ReturnType<typeof coinForState>;
      if (!ids.has(wid)) {
        const here = nodes.filter((n): n is LexiconReplicator => n.domain === 'lexicon' && n.communityId === c.communityId);
        const folk = s.characters.filter(x => x.diedAt === undefined && x.communityId === c.communityId);
        const share = folk.filter(x => tradeOf(x) === trade).length / Math.max(1, folk.length);
        word = coinForState(s, trade, Math.min(1, share * 4), here.map(n => ({ referent: n.payload.referent, phonemes: n.payload.phonemes, channel: n.payload.channel, parent: n.payload.parent })));
      }
      if (word) add({ ...base(`rep-word-${c.communityId}-${trade}`, c, origin, 0.8, 0.3), domain: 'lexicon', payload: { referent: trade, phonemes: word.phonemes, drift: 0, channel: word.channel, parent: word.parent } }, [c.id]);
    }
  }
  const events = ledgerOf(s);
  // History can receive an older dated record; IDs, never an array cursor, establish novelty.
  for (const e of events.filter(e => !ids.has(`rep-event-${e.id}`))) {
    const witnesses = (e.witnesses ?? []).filter(id => { const c = chars.get(id); return c && c.diedAt === undefined && (c.kin?.bornYear === undefined || c.kin.bornYear <= e.year); });
    const who = witnesses[0] ? chars.get(witnesses[0]) : undefined;
    // Anonymous regional history is not assigned fabricated witnesses.
    if (!who) continue;
    const origin: Origin = { kind: 'event', eventId: e.id };
    const b = base(`rep-event-${e.id}`, who, origin, 0.7, /flood|blight|death|crime|raid/.test(e.kind) ? 0.95 : 0.5);
    if (e.kind === 'ruling') { const medium = precedentMedium(s, e.settlementId, witnesses.map(id => chars.get(id)!)); add({ ...b, ...(medium ? { medium } : {}), domain: 'precedent', payload: { eventId: e.id, scope: 'parties', force: 'example' } }, witnesses); }
    else if (/flood|blight|death|omen|wreck|raid|crime|dispute|harvest/.test(e.kind)) {
      const g = s.world.communities.find(g => g.id === e.settlementId);
      const oral = g ? composeOral(e, g) : undefined;
      // Real event state, not a fixed stamp: a known actor means it was someone's conduct; an omen
      // kind is literally a warning sign; otherwise it's honestly unknown rather than guessed.
      // ('ancestral' isn't reachable here: `witnesses` above is already required non-empty for this
      // replicator to be created at all, so a genesis etiology always has a live, eligible witness by
      // construction — 'ancestral' is a real transition only once that witness later dies, handled in
      // transmission.ts's drift step below, not a possibility at first telling.)
      const cause = e.actorId ? 'conduct' : e.kind === 'omen' ? 'warning' : 'unknown';
      add({ ...b, domain: 'etiology', payload: { eventId: e.id, cause, operator: 'account', ...(oral ? { oral } : {}) } }, witnesses);
    }
  }
  for (const g of s.world.communities) {
    const c = g.residents.map(id => chars.get(id)).find(c => c && c.diedAt === undefined); if (!c) continue;
    g.customs.forEach((_, index) => add({ ...base(`rep-custom-${g.id}-${index}`, c, { kind: 'custom', communityId: g.id, index }, 0.8, 0.4), domain: 'ritual', payload: { customIndex: index, communityId: g.id, participation: 'neighbours', frequency: 'occasion' } }, [c.id]));
  }
  for (const b of s.world.buildings ?? []) {
    const c = chars.get(b.builderId); if (!c || b.completedTick === undefined) continue;
    add({ ...base(`rep-building-${b.id}`, c, { kind: 'building', buildingId: b.id }, 0.9, 0.2), domain: 'architecture', payload: { buildingId: b.id, adaptation: 'original', communal: b.kind === 'hall' } }, [c.id]);
    // Ornament is spared only by a maker with surplus beyond need; its motif is the building's own read form.
    const surplus = Object.values(lifeOf(c).stores).reduce<number>((a, v) => a + (v ?? 0), 0);
    if (surplus >= 6) { const form = architectureOf(s, b); add({ ...base(`rep-style-${b.id}`, c, { kind: 'building', buildingId: b.id }, 0.85, 0.3), domain: 'style', payload: { motifId: `${form.material}-${form.roof}${form.braced ? '-braced' : ''}`, elaboration: unit(Math.min(1, surplus / 20)), appliedTo: { domain: 'architecture', nodeId: `rep-building-${b.id}` } } }, [c.id]); }
  }
  // A horizon is received once from actual holders, never assigned eyewitness status.
  // Use a snapshot so this pass cannot invent chains through newly assigned positions.
  const snapshot = [...chars.values()];
  const holders = new Map<string, CharacterCard[]>();
  for (const c of snapshot) if (c.diedAt === undefined) for (const [id, p] of Object.entries(c.cultural?.positions ?? {})) if (p.adoption > ADOPTION_THRESHOLD) holders.set(id, [...(holders.get(id) ?? []), c]);
  for (const c of snapshot) {
    if (c.diedAt !== undefined || !c.communityId || c.cultural?.horizonVersion === 1) continue;
    const positions = { ...c.cultural?.positions };
    const kin = new Set([...(c.kin?.parents ?? []), ...(c.kin?.children ?? []), ...(c.kin?.spouseId ? [c.kin.spouseId] : [])]);
    const candidates = nodes.filter(n => n.extinctAt === undefined && !positions[n.id] && !(n.domain === 'etiology' && n.payload.oral)).flatMap(n => {
      const source = holders.get(n.id)?.filter(p => p.id !== c.id && (p.communityId === c.communityId || kin.has(p.id) || c.bonds?.[p.id] !== undefined)).sort((a, b) => Number(kin.has(b.id)) - Number(kin.has(a.id)) || (c.bonds?.[b.id] ?? 0) - (c.bonds?.[a.id] ?? 0) || a.id.localeCompare(b.id))[0];
      return source ? [{ n, source }] : [];
    });
    const domains: ReplicatorDomain[] = ['ritual', 'lexicon', 'technique', 'etiology', 'precedent', 'architecture', 'apparatus', 'counterform', 'style', 'doctrine'];
    for (let round = 0; round < 3; round++) for (const domain of domains) {
      if (Object.keys(positions).length >= MAX_POSITIONS) break;
      const chosen = candidates.filter(x => x.n.domain === domain && !positions[x.n.id]).sort((a, b) => Number(b.n.domain === 'technique' && b.n.payload.trade === tradeOf(c)) - Number(a.n.domain === 'technique' && a.n.payload.trade === tradeOf(c)) || a.n.id.localeCompare(b.n.id))[0];
      if (!chosen) continue;
      const trust = c.bonds?.[chosen.source.id] ?? 0;
      positions[chosen.n.id] = { attention: chosen.n.salience, adoption: trust < -1 ? 0 : unit(0.3 + Math.max(0, trust) * 0.04 + (kin.has(chosen.source.id) ? 0.15 : 0)), rejection: trust < -1 ? 0.5 : 0, fromId: chosen.source.id, tick };
    }
    chars.set(c.id, { ...c, cultural: { positions, horizonVersion: 1 } });
  }
  return { ...s, characters: [...chars.values()], world: { ...s.world, knowledge: { version: 1, nodes, lastTick: s.world.knowledge?.lastTick ?? -1, scannedEvents: events.length } } };
}
/** A ruling is written down only where a finished reading hall stands and a witness actually holds pelt to scrape; otherwise it stays oral (no medium). */
export function precedentMedium(s: AmnesiacState, communityId: string | undefined, witnesses: CharacterCard[]): ManuscriptMedium | undefined {
  if (!communityId) return undefined;
  const hall = (s.world?.buildings ?? []).some(b => b.communityId === communityId && b.use === 'reading hall' && b.completedTick !== undefined && b.state !== 'ruined');
  if (!hall || !witnesses.some(c => (lifeOf(c).stores.pelt ?? 0) > 0)) return undefined;
  const g = s.world?.communities.find(g => g.id === communityId);
  const piety = g ? (g.culture?.piety ?? culturalPressure(s, g).piety ?? 0) : 0;
  return { carrier: 'scraped_parchment', mode: 'scribal', ...(piety > 0.4 ? { illuminated: true } : {}) };
}
