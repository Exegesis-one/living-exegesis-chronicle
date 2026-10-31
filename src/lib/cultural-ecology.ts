import { coherentBinding, rebindSeed, type ConceptCluster, type LocalReferent, type LocalRelation, type SeedBinding } from './concept-clusters';
import { type Modality, type PhraseRegime } from './phrase-regimes';
import { authorityFitness, bounded, type AuthorityProfile, type CarrierStanding } from './cultural-authority';

export type CulturalMedium = 'tale' | 'song' | 'custom' | 'rite' | 'codex' | 'lullaby' | 'dialect' | 'monument' | 'family-rite' | 'practice';
export type ArrowType = 'causes' | 'remembers' | 'coordinates' | 'legitimates' | 'resembles' | 'exchanges';
export type CulturalHabitat = 'public' | 'marginal' | 'refugium' | 'seed' | 'resurgent' | 'lost';
export interface CulturalCarrier {
  readonly id: string;
  readonly bornYear: number;
  readonly diedYear?: number;
  readonly contacts: readonly string[];
  readonly receptivity: number;
  readonly retention: number;
  readonly standing: CarrierStanding;
}
export interface CulturalSeed {
  readonly id: string;
  readonly cluster: ConceptCluster;
  readonly binding: SeedBinding;
  readonly originYear: number;
  /** Only these explicit people can remember the origin firsthand. */
  readonly witnessIds: readonly string[];
  readonly regime: PhraseRegime;
  readonly arrow: ArrowType;
  readonly modality: Modality;
  readonly medium: CulturalMedium;
  readonly resonance: number;
}
export interface CulturalFragment {
  readonly id: string;
  readonly seedId: string;
  readonly carrierId: string;
  readonly receivedYear: number;
  readonly parentId?: string;
  readonly binding: SeedBinding;
  readonly regime: PhraseRegime;
  readonly arrow: ArrowType;
  readonly modality: Modality;
  readonly medium: CulturalMedium;
  readonly formStrength: number;
  readonly reasonStrength: number;
  readonly resonance: number;
  /** Pointers survive even when the carrier can no longer explain them. */
  readonly originEventIds: readonly string[];
  readonly relationSourceIds: readonly string[];
  readonly knowledge: 'witnessed' | 'reported' | 'form-only';
  readonly continuity: 'transmitted' | 'reconstructed';
}
export interface CulturalEcology {
  readonly year: number;
  readonly fragments: readonly CulturalFragment[];
  /** At most one current fragment per carrier/seed; ancestors remain in fragments. */
  readonly holdings: readonly string[];
  readonly habitats: Readonly<Record<string, CulturalHabitat>>;
}
export interface RebindingOpportunity {
  readonly seedId: string;
  readonly carrierId: string;
  readonly roles: Readonly<Record<string, string>>;
  /** Existing interpretation/observation IDs; not automatically world events. */
  readonly sourceIds: readonly string[];
  readonly regime?: PhraseRegime;
  readonly arrow?: ArrowType;
  readonly modality?: Modality;
  readonly medium?: CulturalMedium;
}
export interface EcologyEnvironment {
  readonly authority: AuthorityProfile;
  readonly suppressedSeedIds: readonly string[];
  readonly crisis: number;
  readonly circulation: number;
  readonly referents: readonly LocalReferent[];
  readonly relations: readonly LocalRelation[];
  readonly rebindings: readonly RebindingOpportunity[];
  /** Current interpretations, not proof, law enactments or historical events. */
  readonly interpretations: readonly {
    readonly sourceId: string;
    readonly carrierId: string;
    readonly roles: Readonly<Record<string, string>>;
    readonly arrow: ArrowType;
    readonly modality: Modality;
    readonly regime: PhraseRegime;
  }[];
}
// These media can shelter forms outside the public forum; they do not guarantee survival.
export const REFUGE_MEDIA: readonly CulturalMedium[] = ['lullaby', 'dialect', 'monument', 'family-rite', 'song'];
const alive = (c: CulturalCarrier, year: number) => c.bornYear <= year && (c.diedYear === undefined || c.diedYear > year);
const random = (key: string) => {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
};
const strong = (f: CulturalFragment) => f.formStrength >= 0.08;
export function beginCulturalEcology(year: number, seeds: readonly CulturalSeed[], carriers: readonly CulturalCarrier[], env: EcologyEnvironment): CulturalEcology {
  if (!Number.isSafeInteger(year)) throw new Error('Culture needs an explicit active year');
  if (new Set(seeds.map(s => s.id)).size !== seeds.length || new Set(carriers.map(c => c.id)).size !== carriers.length) throw new Error('Duplicate cultural identity');
  const fragments = seeds.map(seed => {
    const carrier = carriers.find(c => c.id === seed.binding.carrierId);
    if (!carrier || !alive(carrier, year) || seed.originYear > year || !seed.binding.eventIds.length ||
      !coherentBinding(seed.cluster, seed.binding, env.referents, env.relations.filter(r => seed.binding.eventIds.includes(r.sourceId)))) throw new Error(`Ungrounded cultural seed: ${seed.id}`);
    const witnessed = seed.witnessIds.includes(carrier.id) && carrier.bornYear <= seed.originYear;
    return {
      id: `${seed.id}:${carrier.id}:${year}`, seedId: seed.id, carrierId: carrier.id, receivedYear: year,
      binding: { ...seed.binding, roles: { ...seed.binding.roles }, parentIds: [...seed.binding.parentIds], eventIds: [...seed.binding.eventIds] },
      regime: seed.regime, arrow: seed.arrow, modality: seed.modality, medium: seed.medium,
      formStrength: 1, reasonStrength: witnessed ? 1 : 0.7, resonance: bounded(seed.resonance),
      originEventIds: [...seed.binding.eventIds], knowledge: witnessed ? 'witnessed' as const : 'reported' as const,
      relationSourceIds: env.relations.filter(r => seed.binding.eventIds.includes(r.sourceId) && seed.cluster.relations.some(edge => r.from === seed.binding.roles[edge.from] && r.to === seed.binding.roles[edge.to] && r.kind === edge.kind)).map(r => r.sourceId),
      continuity: 'transmitted' as const,
    };
  });
  return { year, fragments, holdings: fragments.map(f => f.id), habitats: Object.fromEntries(seeds.map(s => [s.id, 'public' as const])) };
}
export function heldFragments(state: CulturalEcology): readonly CulturalFragment[] {
  const held = new Set(state.holdings);
  return state.fragments.filter(f => held.has(f.id));
}
/** One synchronous active year. No catch-up clock, ledger writes, inferred contact or invented births. */
export function stepCulturalEcology(state: CulturalEcology, seeds: readonly CulturalSeed[], carriers: readonly CulturalCarrier[], env: EcologyEnvironment, runSeed: string): CulturalEcology {
  const year = state.year + 1;
  const live = carriers.filter(c => alive(c, year)).sort((a, b) => a.id.localeCompare(b.id));
  const carrierById = new Map(live.map(c => [c.id, c]));
  const seedById = new Map(seeds.map(s => [s.id, s]));
  const suppressed = new Set(env.suppressedSeedIds);
  const previous = heldFragments(state).filter(f => carrierById.has(f.carrierId));
  const updated = new Map<string, CulturalFragment>();
  for (const f of previous) {
    const carrier = carrierById.get(f.carrierId);
    if (!carrier) continue;
    const sheltered = suppressed.has(f.seedId) && REFUGE_MEDIA.includes(f.medium);
    const formDecay = sheltered ? 0.003 : suppressed.has(f.seedId) ? 0.04 : 0.005;
    const reasonStrength = f.reasonStrength * (0.95 + bounded(carrier.retention) * 0.025);
    updated.set(f.id, { ...f, formStrength: f.formStrength * (1 - formDecay), reasonStrength,
      knowledge: reasonStrength < 0.12 ? 'form-only' : f.knowledge });
  }
  const additions: CulturalFragment[] = [];
  const holdings = new Map(previous.map(f => [`${f.carrierId}\u0000${f.seedId}`, f.id]));
  for (const listener of live) {
    for (const seed of seeds) {
      const key = `${listener.id}\u0000${seed.id}`;
      const oldId = holdings.get(key);
      const old = oldId ? updated.get(oldId) : undefined;
      // A retained interpretation is not overwritten by whichever neighbour was visited last.
      if (old && old.formStrength >= 0.35) continue;
      const sources = previous.filter(f => f.seedId === seed.id && listener.contacts.includes(f.carrierId) && f.carrierId !== listener.id && strong(f)).sort((a, b) => a.id.localeCompare(b.id));
      if (!sources.length) continue;
      const index = Math.floor(random(`${runSeed}:${year}:${listener.id}:${seed.id}:source`) * sources.length);
      const source = sources[index];
      if (!source) continue;
      const speaker = carrierById.get(source.carrierId);
      const faded = updated.get(source.id);
      if (!speaker || !faded || !strong(faded)) continue;
      const standing = authorityFitness(env.authority, speaker.standing, year - speaker.bornYear >= 60, source.continuity === 'reconstructed');
      const sheltered = suppressed.has(seed.id) && REFUGE_MEDIA.includes(source.medium);
      // Suppressed private channels can carry what the public authority will not hear.
      const access = suppressed.has(seed.id) ? sheltered ? 0.3 : 0 : 0.15 + standing.authorityFitness * (0.35 + standing.influence * 0.3);
      const chance = bounded((access + (sheltered ? bounded(env.crisis) * 0.35 : 0)) * bounded(env.circulation) * bounded(listener.receptivity) * (0.4 + source.resonance * 0.6));
      if (random(`${runSeed}:${year}:${listener.id}:${seed.id}:receive`) >= chance) continue;
      const id = `${seed.id}:${listener.id}:${year}`;
      const opportunity = env.rebindings.find(r => r.seedId === seed.id && r.carrierId === listener.id && r.sourceIds.length > 0 &&
        r.sourceIds.every(s => s.trim().length > 0) && env.interpretations.some(e => r.sourceIds.includes(e.sourceId) && e.carrierId === listener.id &&
          seed.cluster.nodes.every(n => e.roles[n.id] === r.roles[n.id]) && e.arrow === (r.arrow ?? source.arrow) &&
          e.modality === (r.modality ?? source.modality) && e.regime === (r.regime ?? source.regime)));
      const availableRelations = opportunity ? env.relations.filter(r => opportunity.sourceIds.includes(r.sourceId)) : env.relations;
      const rebound = opportunity ? rebindSeed(seed.cluster, source.binding,
        { id: `${id}:binding`, carrierId: listener.id, roles: opportunity.roles, eventIds: [] }, env.referents, availableRelations) : undefined;
      const binding = rebound ?? { ...source.binding, id: `${id}:binding`, carrierId: listener.id,
        roles: { ...source.binding.roles }, parentIds: [source.binding.id], eventIds: [...source.binding.eventIds] };
      const reasonStrength = faded.reasonStrength * 0.8;
      additions.push({ ...faded, id, parentId: source.id, carrierId: listener.id, receivedYear: year, binding,
        arrow: rebound ? opportunity?.arrow ?? source.arrow : source.arrow,
        regime: rebound ? opportunity?.regime ?? source.regime : source.regime,
        modality: rebound ? opportunity?.modality ?? source.modality : source.modality,
        medium: rebound ? opportunity?.medium ?? source.medium : source.medium,
        relationSourceIds: rebound ? availableRelations.filter(r => seed.cluster.relations.some(edge => r.from === binding.roles[edge.from] && r.to === binding.roles[edge.to] && r.kind === edge.kind)).map(r => r.sourceId) : [...source.relationSourceIds],
        formStrength: Math.max(faded.formStrength, 0.85), reasonStrength,
        knowledge: reasonStrength < 0.12 ? 'form-only' : 'reported', continuity: source.continuity });
      holdings.set(key, id);
    }
  }
  const fragments = [...state.fragments.map(f => updated.get(f.id) ?? f), ...additions];
  const currentIds = [...holdings.values()].filter(id => {
    const f = updated.get(id) ?? additions.find(a => a.id === id);
    return f && strong(f);
  });
  const currentSet = new Set(currentIds);
  const current = fragments.filter(f => currentSet.has(f.id));
  const habitats = Object.fromEntries([...seedById.keys()].map(id => {
    const forms = current.filter(f => f.seedId === id);
    const wasHidden = ['refugium', 'seed', 'marginal'].includes(state.habitats[id] ?? '');
    const habitat: CulturalHabitat = !forms.length ? 'lost' : suppressed.has(id)
      ? forms.some(f => REFUGE_MEDIA.includes(f.medium)) ? 'refugium' : 'marginal'
      : wasHidden && bounded(env.crisis) > 0 && additions.some(f => f.seedId === id) ? 'resurgent'
      : state.habitats[id] === 'resurgent' ? 'resurgent'
      : forms.every(f => f.reasonStrength < 0.12) ? 'seed' : 'public';
    return [id, habitat];
  }));
  return { year, fragments, holdings: currentIds, habitats };
}

export interface RevivalEcology {
  readonly practiceSourceIds: readonly string[];
  readonly adaptationSourceIds: readonly string[];
  readonly consequenceSourceIds: readonly string[];
  readonly tacitContinuity: number;
  readonly scriptFidelity: number;
  readonly rigidity: number;
  readonly evidence: readonly { readonly id: string; readonly kind: 'practice' | 'adaptation' | 'consequence'; readonly sourceId: string }[];
}
/** Historical accuracy and present participation are separate judgments, not a utility score. */
export function assessCulturalRevival(input: RevivalEcology) {
  const grounded = (ids: readonly string[], kind: 'practice' | 'adaptation' | 'consequence') => ids.filter(id => input.evidence.some(e => e.id === id && e.kind === kind && e.sourceId.trim().length > 0));
  const participation = grounded(input.practiceSourceIds, 'practice').length > 0;
  const adaptation = grounded(input.adaptationSourceIds, 'adaptation').length > 0;
  const consequences = grounded(input.consequenceSourceIds, 'consequence');
  return {
    kind: !participation ? 'preserved-only' as const
      : adaptation && consequences.length > 0 ? 'living' as const
      : bounded(input.tacitContinuity) < 0.2 && bounded(input.rigidity) > 0.7 ? 'taxidermied' as const : 'uncertain' as const,
    historicalFidelity: bounded(input.scriptFidelity), tacitContinuity: bounded(input.tacitContinuity),
    currentValueSourceIds: consequences,
  };
}
/** Archive recovery needs an actual archived fragment. It cannot manufacture continuity or eyewitnesses. */
export function reconstructCulturalFragment(state: CulturalEcology, fragmentId: string, carrier: CulturalCarrier, medium: CulturalMedium): CulturalEcology {
  const source = state.fragments.find(f => f.id === fragmentId);
  if (!source || !alive(carrier, state.year)) return state;
  const id = `${source.seedId}:${carrier.id}:${state.year}:reconstructed`;
  if (state.fragments.some(f => f.id === id)) return state;
  const fragment: CulturalFragment = { ...source, id, parentId: source.id, carrierId: carrier.id, receivedYear: state.year,
    binding: { ...source.binding, id: `${id}:binding`, carrierId: carrier.id, parentIds: [source.binding.id], roles: { ...source.binding.roles } },
    medium, formStrength: 1, reasonStrength: Math.min(0.1, source.reasonStrength), knowledge: 'form-only', continuity: 'reconstructed' };
  const existing = new Set(state.fragments.filter(f => f.seedId === source.seedId && f.carrierId === carrier.id).map(f => f.id));
  return { ...state, fragments: [...state.fragments, fragment], holdings: [...state.holdings.filter(id => !existing.has(id)), id],
    habitats: { ...state.habitats, [source.seedId]: 'seed' } };
}
