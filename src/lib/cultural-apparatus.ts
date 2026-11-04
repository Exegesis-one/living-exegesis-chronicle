// Read the existing cultural graph; never replay a second population or manufacture past transmission.
import { characterName, type AmnesiacState, type CharacterCard } from './amnesiac';
import { ledgerOf } from './events';
import { adoptedReplicators, ancestryOf, renderReplicator, type CulturalReplicator } from './replicators';
import { CONCEPT_CLUSTERS, culturalFitness, coherentBinding, type SeedBinding, type LocalReferent, type LocalRelation } from './concept-clusters';
import { evaluatePhrase, type PhraseGround, type PhraseRegime, type Utterance, type Modality } from './phrase-regimes';
import { griefSpeech } from './counterform-speech';
import { livingMeaning, stageOf } from './counterform';

export interface CulturalTrace {
  readonly id: string; readonly label: string; readonly text: string;
  readonly eventId?: string; readonly cite?: string | undefined; readonly missing: boolean;
}
export interface CulturalAccount {
  readonly nodeId: string; readonly familyId: string; readonly residentId: string; readonly communityId: string;
  readonly title: string; readonly claim: string; readonly utterance: Utterance;
  readonly knowledge: 'remembered' | 'reported' | 'own-practice' | 'form-only' | 'unknown';
  readonly fitness: ReturnType<typeof culturalFitness>;
  readonly warrant: ReturnType<typeof evaluatePhrase>;
  readonly binding?: SeedBinding;
  readonly trace: readonly CulturalTrace[];
  readonly drift: readonly string[];
  readonly holders: number; readonly rejections: number;
  readonly authority: { readonly prestige: number; readonly influence: number; readonly transmission: number; readonly permission: 'unknown' };
  readonly alternatives: readonly { readonly nodeId: string; readonly residentId: string; readonly name: string; readonly text: string }[];
}
export type ScholarMove = 'excavate' | 'restore' | 'dissolve' | 'cultivate' | 'suspend';
export interface ScholarJudgment {
  readonly id: string; readonly tick: number; readonly residentId: string; readonly nodeId: string; readonly familyId: string;
  readonly move: ScholarMove; readonly note: string; readonly claim: string; readonly regime: PhraseRegime;
  readonly basisIds: readonly string[];
}
export const SCHOLAR_MOVES: readonly { move: ScholarMove; label: string }[] = [
  { move: 'excavate', label: 'Excavate' }, { move: 'restore', label: 'Restore' },
  { move: 'dissolve', label: 'Dissolve' }, { move: 'cultivate', label: 'Cultivate' }, { move: 'suspend', label: 'We do not know' },
];
export const REGIME_LABELS: Record<PhraseRegime, string> = {
  causal: 'Mechanics & causes', covenant: 'Agreements & obligations', civic: 'Participation & consequences',
  mythic: 'Lineage & observance', elegiac: 'Loss & remembrance', exchange: 'Offers & receipts',
};
function mediation(n: CulturalReplicator): { regime: PhraseRegime; modality: Modality; reasoning: boolean } {
  switch (n.domain) {
    case 'technique': case 'architecture': case 'apparatus': return { regime: 'causal', modality: 'possible', reasoning: true };
    case 'precedent': return { regime: 'covenant', modality: n.payload.force === 'obligation' ? 'obligatory' : 'possible', reasoning: true };
    case 'etiology': return { regime: n.payload.oral?.regime ?? 'mythic', modality: n.payload.oral?.modality === 'forbidden' || n.payload.oral?.modality === 'contingent' ? 'possible' : n.payload.oral?.modality ?? 'possible', reasoning: n.payload.cause !== 'unknown' };
    case 'ritual': return { regime: 'civic', modality: 'actual', reasoning: false };
    case 'counterform': return { regime: n.payload.species === 'grief' ? 'elegiac' : 'civic', modality: 'actual', reasoning: false };
    case 'lexicon': return { regime: 'mythic', modality: 'actual', reasoning: false };
    case 'style': return { regime: 'civic', modality: 'actual', reasoning: false };
    case 'doctrine': return { regime: 'mythic', modality: 'actual', reasoning: true };
  }
}
function originTrace(s: AmnesiacState, n: CulturalReplicator): CulturalTrace {
  const o = n.origin;
  if (o.kind === 'event') {
    const event = ledgerOf(s).find(e => e.id === o.eventId);
    return { id: o.eventId, label: event ? `Recorded event · year ${event.year}` : 'Unrecorded origin', text: event?.text ?? 'The ledger has no surviving record for this pointer.', missing: !event,
      ...(event ? { eventId: event.id, cite: event.citation.cite } : {}) };
  }
  if (o.kind === 'work') {
    const c = s.characters.find(c => c.id === o.personId), entry = c?.entries[o.entryIndex];
    return { id: `work:${o.personId}:${o.entryIndex}`, label: 'Recorded work reading', text: entry ? `${c ? characterName(c, 0) : 'Unknown worker'}: ${entry.value}` : 'The worker’s original entry is unavailable.', cite: entry?.citation.cite, missing: !entry };
  }
  if (o.kind === 'custom') {
    const custom = s.world?.communities.find(g => g.id === o.communityId)?.customs[o.index];
    return { id: `custom:${o.communityId}:${o.index}`, label: 'Recorded custom · not proof of its purpose', text: custom?.text ?? 'The original custom is unavailable.', cite: custom?.citation.cite, missing: !custom };
  }
  const b = s.world?.buildings?.find(b => b.id === o.buildingId);
  return { id: o.buildingId, label: 'Material origin', text: b?.description ?? 'The original building is unavailable.', cite: b?.citation.cite, missing: !b };
}
/** Only a resident's actual adopted position grants access to an account. */
export function culturalAccount(s: AmnesiacState, c: CharacterCard, nodeId: string): CulturalAccount | undefined {
  const node = adoptedReplicators(s, c).find(n => n.id === nodeId);
  if (!node) return undefined;
  const position = c.cultural?.positions[node.id];
  const source = position?.fromId ? s.characters.find(p => p.id === position.fromId) : undefined;
  const origin = originTrace(s, node);
  const chain = ancestryOf(s, node);
  const nodes = s.world?.knowledge?.nodes ?? [];
  const trace: CulturalTrace[] = [
    { id: `holding:${c.id}:${node.id}`, label: 'Current keeping', text: renderReplicator(s, node), missing: false },
    { id: `receipt:${c.id}:${node.id}`, label: source ? 'Recorded receipt' : 'Receipt boundary', text: source ? `Received from ${characterName(source, 0)} at tick ${position?.tick ?? node.tick}.` : node.contributorId === c.id ? 'This is the contributor’s own recorded version.' : 'No giver is recorded for this holding; the chain of contact is unknown.', missing: !source && node.contributorId !== c.id },
    ...[...chain].reverse().filter(n => n.id !== node.id).map(n => ({ id: n.id, label: `Earlier ${n.domain} · tick ${n.tick}`, text: renderReplicator(s, n), missing: false })),
    ...chain.flatMap(n => n.parentIds.filter(id => !nodes.some(p => p.id === id)).map(id => ({ id, label: 'Missing parent', text: 'A parent pointer survives, but its content is unavailable.', missing: true }))),
    origin,
  ];
  const event = origin.eventId ? ledgerOf(s).find(e => e.id === origin.eventId) : undefined;
  let knowledge: CulturalAccount['knowledge'] = origin.missing ? 'unknown' : event?.witnesses?.includes(c.id) ? 'remembered'
    : source ? 'reported' : node.contributorId === c.id ? 'own-practice' : 'unknown';
  let claim = renderReplicator(s, node);
  const plan = mediation(node);
  if (node.domain === 'counterform') {
    claim = livingMeaning(s, node);
    if (node.payload.species === 'grief') {
      const speech = griefSpeech(s, c, node, true);
      knowledge = speech.knowledge === 'remembered' ? 'remembered' : speech.knowledge === 'reported' ? 'reported' : 'form-only';
      claim = speech.body;
    } else if (stageOf(s, node) === 'rite' || stageOf(s, node) === 'tradition') knowledge = 'form-only';
  }
  const utterance: Utterance = { id: `account:${c.id}:${node.id}`, speakerId: c.id, subjectId: node.familyId,
    claimId: `${node.id}:meaning`, form: claim, intent: plan.regime, inferentialRole: plan.reasoning ? 'reason' : knowledge === 'form-only' ? 'fossil' : 'ritual',
    participatesInReasoning: plan.reasoning, modality: plan.modality };
  const grounds: PhraseGround[] = [];
  // A recorded ruling supports only its original parties, not the variant's expanded jurisdiction.
  if (node.domain === 'precedent' && event?.kind === 'ruling' && node.payload.scope === 'parties' && node.payload.force === 'example' && node.generation === 0) grounds.push({ id: event.id, claimId: utterance.claimId,
    subjectId: utterance.subjectId, kind: 'enactment', stance: 'supports', sourceId: event.id, provenance: 'recorded' });
  const cluster = CONCEPT_CLUSTERS.find(cl => cl.id === 'source-embodiment-transmission');
  const referents: LocalReferent[] = [{ id: origin.id, kind: origin.eventId ? 'event' : 'practice' }, { id: node.id, kind: 'practice' }, { id: c.id, kind: 'person' }];
  const relations: LocalRelation[] = origin.missing ? [] : [{ from: origin.id, to: node.id, kind: 'embodies', sourceId: node.id },
    { from: node.id, to: c.id, kind: 'transmits', sourceId: `holding:${c.id}:${node.id}` }];
  const binding: SeedBinding | undefined = cluster && !origin.missing ? { id: utterance.id, clusterId: cluster.id, carrierId: c.id,
    roles: { a: origin.id, b: node.id, c: c.id }, parentIds: node.parentIds, eventIds: origin.eventId ? [origin.eventId] : [] } : undefined;
  const warrant = evaluatePhrase(utterance, grounds);
  const fitness = cluster ? culturalFitness(cluster, { supported: grounds.length, defeated: 0, rhythm: node.domain === 'counterform' && node.payload.medium === 'sound' ? 1 : 0,
    repetition: position?.adoption ?? 0, salience: node.salience, candidateBindings: binding && coherentBinding(cluster, binding, referents, relations) ? [binding] : [], referents, localRelations: relations })
    : { inferentialFitness: null, resonanceFitness: 0, generativityFitness: 0, coherentBindings: 0 };
  const parent = chain.find(n => node.parentIds.includes(n.id) && n.familyId === node.familyId);
  const drift: string[] = [];
  if (parent && JSON.stringify(parent.payload) !== JSON.stringify(node.payload)) drift.push('The received form differs from its recorded parent.');
  if (node.domain === 'precedent' && parent?.domain === 'precedent') {
    if (node.payload.force !== parent.payload.force) drift.push(`Modal drift: ${parent.payload.force} → ${node.payload.force}.`);
    if (node.payload.scope !== parent.payload.scope) drift.push(`Jurisdiction drift: ${parent.payload.scope} → ${node.payload.scope}.`);
  }
  if (node.domain === 'etiology' && parent?.domain === 'etiology' && node.payload.cause !== parent.payload.cause) drift.push(`Arrow drift: ${parent.payload.cause} → ${node.payload.cause}; this is a changed attribution, not new history.`);
  if (knowledge === 'form-only') drift.push('The form survives without an explainable origin in this person’s memory.');
  const living = s.characters.filter(p => p.diedAt === undefined);
  const holders = living.filter(p => (p.cultural?.positions[node.id]?.adoption ?? 0) > 0.1).length;
  const alternatives = living.flatMap(p => adoptedReplicators(s, p).filter(n => n.familyId === node.familyId && n.id !== node.id).map(n => ({ nodeId: n.id, residentId: p.id, name: characterName(p, 0), text: renderReplicator(s, n) })))
    .filter((a, i, all) => all.findIndex(b => b.nodeId === a.nodeId) === i).slice(0, 4);
  return { nodeId: node.id, familyId: node.familyId, residentId: c.id, communityId: c.communityId ?? '', title: renderReplicator(s, node), claim, utterance, knowledge,
    fitness, warrant, ...(binding ? { binding } : {}), trace, drift, holders, rejections: living.filter(p => (p.cultural?.positions[node.id]?.rejection ?? 0) > 0.2).length,
    authority: { prestige: node.prestige, influence: holders / Math.max(1, living.length), transmission: Math.max(0, chain.filter(n => n.familyId === node.familyId).length - 1), permission: 'unknown' }, alternatives };
}
export function scholarMoveAvailable(account: CulturalAccount, move: ScholarMove): boolean {
  if (move === 'restore') return account.trace.some(t => !t.missing && t.id !== `holding:${account.residentId}:${account.nodeId}` && !!t.cite);
  if (move === 'cultivate') return account.fitness.coherentBindings > 0;
  return true;
}
/** These are the Scholar's reversible readings, not deeds, rule changes or edits to another mind. */
export function recordScholarJudgment(s: AmnesiacState, residentId: string, nodeId: string, move: ScholarMove, note = ''): AmnesiacState {
  const c = s.characters.find(c => c.id === residentId);
  const account = c ? culturalAccount(s, c, nodeId) : undefined;
  if (!account || !scholarMoveAvailable(account, move)) return s;
  const trimmed = note.trim().slice(0, 500);
  if ((move === 'dissolve' || move === 'restore' || move === 'cultivate') && !trimmed) return s;
  const prior = s.scholarJudgments?.find(j => j.residentId === residentId && j.nodeId === nodeId);
  if (prior?.move === move && prior.note === trimmed) return s;
  const judgment: ScholarJudgment = { id: `scholar:${residentId}:${nodeId}`, tick: s.world?.ticks ?? 0, residentId, nodeId, familyId: account.familyId,
    move, note: trimmed, claim: account.claim, regime: account.utterance.intent, basisIds: account.trace.filter(t => !t.missing).map(t => t.id) };
  return { ...s, scholarJudgments: [...(s.scholarJudgments ?? []).filter(j => j.id !== judgment.id), judgment].slice(-128) };
}