import type { NativeCivilization, NativePerson, NativeStory } from './native-civilization';
import { receiptOf } from './native-account';
import { conceptsOf, type Rel } from './native-concepts';
import { lensOf } from './native-inner';
import { deedOf } from './native-story';

export const REASON_AXES = ['competence', 'virtue', 'power', 'warmth', 'belonging', 'reliance', 'security', 'familiarity'] as const;
export type ReasonAxis = typeof REASON_AXES[number];
export type ReasonVector = Record<ReasonAxis, number>;
export const REASONS = {
  /** Off unless a bake or a world asks for it, like the other layers. */ on: false,
  EVERY: 80, MAX_PERSPECTIVES: 64, MAX_LINKS: 256, MAX_SOURCES: 4, STORIES_PER_STEP: 8, CHANGE: 0.3,
  MAX_DIALOGUE: 64, MAX_ABSTRACTIONS: 16, MAX_PRINCIPLES: 16, MAX_CONTRADICTIONS: 32, MAX_ATTRIBUTIONS: 32, MAX_REVISIONS: 32, MAX_CLUSTERS: 8,
};

export type ReasonRelation = Rel | 'supports' | 'opposes' | 'resembles' | 'threatens' | 'redeems' | 'addresses' | 'participates';
export interface ReasonTarget { kind: 'person' | 'event' | 'concept'; ref: string }
export interface ReasonAffect { valence: number; intensity: number }
export interface ReasonSnapshot {
  values: ReasonVector;
  confidence: number;
  affect: ReasonAffect;
  sourceIds: string[];
  at: number;
  basis: 'witnessed' | 'received' | 'derived';
}
export interface ReasonPerspective extends ReasonSnapshot {
  target: ReasonTarget;
  observations: number;
  previous?: ReasonSnapshot;
}
export interface ReasonLink {
  from: ReasonTarget;
  relation: ReasonRelation;
  to: ReasonTarget;
  weight: number;
  confidence: number;
  sourceIds: string[];
  at: number;
}
export type ReasonActKind = 'question' | 'claim' | 'reason' | 'challenge' | 'counterexample' | 'revision';
export interface ReasonDialogueAct {
  id: string;
  kind: ReasonActKind;
  speakerId: string;
  listenerId: string;
  topic: ReasonTarget;
  sourceIds: string[];
  confidence: number;
  at: number;
}
export interface ReasonAbstraction {
  id: string;
  members: string[];
  values: ReasonVector;
  sourceIds: string[];
  evidenceClusters: string[];
  confidence: number;
  provisional: boolean;
  at: number;
}
export interface ReasonPrinciple {
  id: string;
  topic: ReasonTarget;
  relation: 'supports' | 'opposes';
  sourceIds: string[];
  evidenceClusters: string[];
  confidence: number;
  status: 'provisional' | 'supported';
  at: number;
}
export interface ReasonContradiction {
  id: string;
  topic: ReasonTarget;
  supportSourceIds: string[];
  opposeSourceIds: string[];
  revisionIds?: string[];
  status: 'open';
  at: number;
}
export interface ReasonRevision {
  id: string;
  topic: ReasonTarget;
  from: ReasonSnapshot;
  to: ReasonSnapshot;
  sourceIds: string[];
  cause: 'evidence';
  at: number;
}
export interface ReasonAttribution {
  speakerId: string;
  topic: ReasonTarget;
  act: ReasonActKind;
  basis: 'direct' | 'hearsay' | 'inferred';
  sourceIds: string[];
  confidence: number;
  at: number;
}
export interface NativeReasonSpace {
  version: 1;
  storyCursor: number;
  perspectives: ReasonPerspective[];
  links: ReasonLink[];
  dialogue?: ReasonDialogueAct[];
  abstractions?: ReasonAbstraction[];
  principles?: ReasonPrinciple[];
  contradictions?: ReasonContradiction[];
  revisions?: ReasonRevision[];
  attributions?: ReasonAttribution[];
}

const c01 = (x: number) => Math.max(0, Math.min(1, x));
const c11 = (x: number) => Math.max(-1, Math.min(1, x));
const blank = (): ReasonVector => ({ competence: 0, virtue: 0, power: 0, warmth: 0, belonging: 0, reliance: 0, security: 0, familiarity: 0 });
const keyOf = (t: ReasonTarget) => `${t.kind}:${t.ref}`;
const sourceIds = (...groups: readonly string[][]) => [...new Set(groups.flat().filter(Boolean))].slice(-REASONS.MAX_SOURCES);
const target = (kind: ReasonTarget['kind'], ref: string): ReasonTarget => ({ kind, ref });
function ensureReasonSpace(p: NativePerson): NativeReasonSpace {
  const space = p.reasons ?? { version: 1 as const, storyCursor: Math.max(0, p.stories.length - REASONS.STORIES_PER_STEP), perspectives: [], links: [] };
  space.dialogue ??= []; space.abstractions ??= []; space.principles ??= []; space.contradictions ??= []; space.revisions ??= []; space.attributions ??= [];
  p.reasons = space;
  return space;
}
function appendBounded<T>(items: T[], item: T, max: number) {
  items.push(item);
  if (items.length > max) items.splice(0, items.length - max);
}
export function recordReasonAct(
  w: NativeCivilization, speakerId: string, listenerId: string, kind: ReasonActKind, topic: ReasonTarget, evidence: string[], at: number, confidence = 1,
): ReasonDialogueAct | undefined {
  const sources = sourceIds(evidence);
  if (!sources.length) return;
  const act: ReasonDialogueAct = {
    id: `dialogue:${at}:${speakerId}:${listenerId}:${kind}:${keyOf(topic)}`, kind, speakerId, listenerId,
    topic: { ...topic }, sourceIds: sources, confidence: c01(confidence), at,
  };
  const participants = new Set([speakerId, listenerId]);
  for (const id of participants) {
    const person = w.people.find(p => p.id === id);
    if (!person) continue;
    const space = ensureReasonSpace(person), dialogue = space.dialogue!;
    if (!dialogue.some(previous => previous.id === act.id)) appendBounded(dialogue, act, REASONS.MAX_DIALOGUE);
    if (kind === 'revision') for (const conflict of space.contradictions ?? []) {
      if (keyOf(conflict.topic) === keyOf(topic)) conflict.revisionIds = sourceIds(conflict.revisionIds ?? [], [act.id]);
    }
  }
  return act;
}
export function recordAttributedView(
  observer: NativePerson, speakerId: string, topic: ReasonTarget, act: ReasonActKind, basis: ReasonAttribution['basis'],
  evidence: string[], at: number, confidence: number,
): ReasonAttribution | undefined {
  const sources = sourceIds(evidence);
  if (!sources.length) return;
  const view: ReasonAttribution = { speakerId, topic: { ...topic }, act, basis, sourceIds: sources, confidence: c01(confidence), at };
  const attributions = ensureReasonSpace(observer).attributions!;
  const key = `${speakerId}:${keyOf(topic)}`, index = attributions.findIndex(x => `${x.speakerId}:${keyOf(x.topic)}` === key);
  if (index >= 0) {
    const previous = attributions[index]!;
    attributions[index] = { ...view, sourceIds: sourceIds(previous.sourceIds, view.sourceIds), confidence: Math.max(previous.confidence, view.confidence) };
  } else appendBounded(attributions, view, REASONS.MAX_ATTRIBUTIONS);
  return view;
}
interface ReasonRegard { est: Record<'smart' | 'honest' | 'caring' | 'weak' | 'helpful', number>; n: number; felt: number }
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
function isReasonRegard(value: unknown): value is ReasonRegard {
  if (!isRecord(value) || !isRecord(value['est'])) return false;
  const est = value['est'];
  return typeof value['n'] === 'number' && typeof value['felt'] === 'number'
    && ['smart', 'honest', 'caring', 'weak', 'helpful'].every(axis => typeof est[axis] === 'number');
}
function regardOf(p: NativePerson): Record<string, ReasonRegard> {
  const raw: unknown = p.regard;
  if (!isRecord(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, ReasonRegard] => isReasonRegard(entry[1])));
}
const targetForRef = (w: NativeCivilization, ref: string): ReasonTarget => {
  if (ref.startsWith('event:')) return target('event', ref.slice(6));
  const personRef = ref.replace(/^(person|name):/, '');
  if (w.people.some(p => p.id === personRef)) return target('person', personRef);
  return target('concept', ref);
};
const targetForSymbol = (w: NativeCivilization, p: NativePerson, ref: string): ReasonTarget => {
  if (ref === 'self') return target('person', p.id);
  const personRef = ref.replace(/^(person|name):/, '');
  return w.people.some(p => p.id === personRef) ? target('person', personRef) : target('concept', ref);
};
const snapshotOf = (p: ReasonPerspective): ReasonSnapshot => ({
  values: { ...p.values }, confidence: p.confidence, affect: { ...p.affect }, sourceIds: [...p.sourceIds], at: p.at, basis: p.basis,
});
const distance = (a: ReasonVector, b: ReasonVector) => Math.max(...REASON_AXES.map(axis => Math.abs(a[axis] - b[axis])));
const blend = (to: ReasonVector, from: ReasonVector, amount: number): ReasonVector => {
  const n = c01(amount), out = blank();
  for (const axis of REASON_AXES) out[axis] = c11(to[axis] + (from[axis] - to[axis]) * n);
  return out;
};

/** A relation is an operation on evaluations, not another coordinate in the vector. */
export function transformEvaluation(relation: ReasonRelation, from: ReasonVector, to: ReasonVector, weight = 1): ReasonVector {
  const amount = c01(weight);
  if (relation === 'supports' || relation === 'cause' || relation === 'make') return blend(to, from, relation === 'supports' ? amount : 0.35 * amount);
  if (relation === 'resembles') return blend(to, from, 0.5 * amount);
  if (relation === 'opposes' || relation === 'oppose') {
    const opposite = blank(); for (const axis of REASON_AXES) opposite[axis] = -from[axis];
    return blend(to, opposite, amount);
  }
  const out = { ...to };
  if (relation === 'kin' || relation === 'hold') {
    for (const axis of ['warmth', 'belonging'] as const) out[axis] = c11(to[axis] + amount * (from[axis] - to[axis]));
  } else if (relation === 'give') {
    for (const axis of ['reliance', 'security'] as const) out[axis] = c11(to[axis] + amount * (from[axis] - to[axis]));
  } else if (relation === 'taint' || relation === 'threatens') {
    const axis: ReasonAxis = relation === 'taint' ? 'virtue' : 'security';
    out[axis] = c11(to[axis] - amount * Math.max(0.2, Math.abs(from[axis])));
  } else if (relation === 'contain') out.security = c11(to.security + amount * (1 - to.security));
  else if (relation === 'redeems') {
    out.virtue = c11(to.virtue + amount * Math.max(0, from.virtue));
    out.security = c11(to.security + amount * Math.max(0, from.security));
  }
  return out;
}

function putPerspective(space: NativeReasonSpace, next: ReasonPerspective, aggregate = false) {
  const key = keyOf(next.target), at = space.perspectives.findIndex(p => keyOf(p.target) === key), old = space.perspectives[at];
  if (!old) space.perspectives.push(next);
  else {
    const values = aggregate ? blend(old.values, next.values, 0.28) : { ...next.values };
    const newEvidence = next.sourceIds.some(id => !old.sourceIds.includes(id));
    const revised = newEvidence && distance(old.values, next.values) >= REASONS.CHANGE;
    const previous = revised ? snapshotOf(old) : old.previous;
    if (revised) {
      const revisions = (space.revisions ??= []);
      const revision: ReasonRevision = {
        id: `revision:${key}:${next.at}:${next.sourceIds[0] ?? ''}`, topic: next.target, from: snapshotOf(old),
        to: { ...snapshotOf(next), values: { ...values } }, sourceIds: sourceIds(old.sourceIds, next.sourceIds), cause: 'evidence', at: next.at,
      };
      revisions.push(revision);
      for (const conflict of space.contradictions ?? []) if (keyOf(conflict.topic) === key) conflict.revisionIds = sourceIds(conflict.revisionIds ?? [], [revision.id]);
      if (revisions.length > REASONS.MAX_REVISIONS) revisions.splice(0, revisions.length - REASONS.MAX_REVISIONS);
    }
    space.perspectives[at] = {
      ...old, ...next, values, sourceIds: sourceIds(old.sourceIds, next.sourceIds),
      observations: old.observations + next.observations, ...(previous ? { previous } : {}),
    };
  }
}

function putLink(space: NativeReasonSpace, link: ReasonLink) {
  if (!link.sourceIds.length) return;
  const key = `${keyOf(link.from)}>${link.relation}>${keyOf(link.to)}`, at = space.links.findIndex(x => `${keyOf(x.from)}>${x.relation}>${keyOf(x.to)}` === key);
  if (at >= 0) {
    const old = space.links[at]!;
    space.links[at] = { ...link, sourceIds: sourceIds(old.sourceIds, link.sourceIds), weight: Math.max(old.weight, link.weight), confidence: Math.max(old.confidence, link.confidence) };
  } else space.links.push(link);
}

function trim(space: NativeReasonSpace) {
  if (space.perspectives.length > REASONS.MAX_PERSPECTIVES) {
    space.perspectives.sort((a, b) => {
      const score = (p: ReasonPerspective) => 0.55 * p.confidence + 0.2 * p.affect.intensity + (p.target.kind === 'person' ? 0.2 : p.target.kind === 'concept' ? 0.1 : 0);
      return score(b) - score(a) || b.at - a.at || keyOf(a.target).localeCompare(keyOf(b.target));
    });
    space.perspectives.length = REASONS.MAX_PERSPECTIVES;
  }
  if (space.links.length > REASONS.MAX_LINKS) {
    space.links.sort((a, b) => b.confidence * b.weight - a.confidence * a.weight || b.at - a.at);
    space.links.length = REASONS.MAX_LINKS;
  }
}

function personEvidence(w: NativeCivilization, p: NativePerson): Map<string, { ids: string[]; basis: 'witnessed' | 'received' }> {
  const found = new Map<string, NativeStory[]>(), people = new Set(w.people.map(person => person.id));
  for (const story of p.stories.slice(-64)) {
    const ep = receiptOf(w, story.episodeId);
    if (!ep) continue;
    const targets = new Set([ep.actor, ep.listener]);
    const ref = story.referent ?? '';
    const namedPerson = ref.replace(/^(person|name):/, '');
    if (people.has(ref)) targets.add(ref);
    else if (people.has(namedPerson)) targets.add(namedPerson);
    for (const personId of targets) {
      const stories = found.get(personId) ?? [];
      stories.push(story);
      found.set(personId, stories);
    }
  }
  return new Map([...found].map(([personId, stories]) => {
    const chosen = stories.slice(-2);
    return [personId, {
      ids: sourceIds(...chosen.map(s => [s.id, s.episodeId])),
      basis: chosen.some(s => s.kind === 'witnessed') ? 'witnessed' : 'received',
    }];
  }));
}

function sourcesForSymbol(w: NativeCivilization, p: NativePerson, ref: string): string[] {
  const ids: string[] = [];
  if (ref.startsWith('deed:')) {
    const kind = ref.slice(5), deed = [...(w.mores?.deeds ?? [])].reverse().find(d => d.kind === kind && (d.actor === p.id || d.victims.includes(p.id)));
    if (deed) ids.push(deed.id);
  }
  for (const story of p.stories.slice(-64)) {
    const ep = receiptOf(w, story.episodeId);
    if (!ep) continue;
    const personId = ref.replace(/^person:/, '');
    const matches = ref === 'self' ? ep.actor === p.id || ep.listener === p.id
      : ref === `person:${personId}` ? ep.actor === personId || ep.listener === personId || story.referent === ref
      : ref === `place:${ep.siteId}` || ref === `place:${ep.visitSiteId}` || ep.referent === ref || story.referent === ref;
    if (matches) ids.push(story.id, ep.id);
  }
  return sourceIds(ids);
}

function affectOf(p: NativePerson, valence = p.mood ?? 0): ReasonAffect {
  const v = c11(valence);
  return { valence: v, intensity: Math.abs(v) };
}

function eventVector(success: boolean, outcome: number, response: string): ReasonVector {
  const values = blank();
  values.competence = success ? 0.35 : -0.35;
  values.belonging = response === 'coordinate' ? 0.3 : response === 'repair' ? 0.1 : 0;
  values.reliance = success ? 0.3 : -0.3;
  values.security = c11(outcome / 3);
  values.familiarity = 0.2;
  return values;
}

function addStoryEvidence(w: NativeCivilization, p: NativePerson, space: NativeReasonSpace, story: NativeStory, tick: number) {
  const e = receiptOf(w, story.episodeId);
  if (!e || (story.kind !== 'witnessed' && story.kind !== 'received')) return;
  if (story.kind === 'witnessed' && e.actor !== p.id && e.listener !== p.id && !e.witnesses?.includes(p.id)) return;
  if (story.kind === 'received' && story.fromId === p.id) return;
  const sources = sourceIds([story.id, e.id]), basis = story.kind, lens = lensOf(w, p);
  const confidence = basis === 'witnessed' ? 0.82 : c01(0.62 - 0.35 * lens.skepticism);
  const eventTarget = target('event', e.id), eventValues = eventVector(e.success, e.outcome, e.response);
  putPerspective(space, { target: eventTarget, values: eventValues, confidence, affect: affectOf(p), sourceIds: sources, at: tick, basis, observations: 1 });
  if (e.referent) {
    const topic = targetForRef(w, e.referent);
    putPerspective(space, { target: topic, values: eventValues, confidence: confidence * 0.85, affect: affectOf(p), sourceIds: sources, at: tick, basis, observations: 1 }, true);
    putLink(space, { from: eventTarget, relation: 'addresses', to: topic, weight: 1, confidence, sourceIds: sources, at: tick });
    if (e.outcome !== 0) putLink(space, { from: eventTarget, relation: e.outcome > 0 ? 'supports' : 'opposes', to: topic, weight: c01(Math.abs(e.outcome) / 3), confidence, sourceIds: sources, at: tick });
  }
  for (const personId of new Set([e.actor, e.listener])) {
    if (personId !== p.id) putLink(space, { from: target('person', personId), relation: 'participates', to: eventTarget, weight: 1, confidence, sourceIds: sources, at: tick });
  }
}

function addRegard(w: NativeCivilization, p: NativePerson, space: NativeReasonSpace, tick: number, evidenceByPerson: Map<string, { ids: string[]; basis: 'witnessed' | 'received' }>) {
  for (const [personId, regard] of Object.entries(regardOf(p))) {
    const evidence = evidenceByPerson.get(personId);
    if (!evidence) continue;
    const est = regard.est, affinity = w.affinity?.[`${p.id}>${personId}`] ?? 0, values = blank();
    values.competence = c11(est.smart);
    values.virtue = c11((est.honest + est.caring) / 2);
    values.power = c11(-est.weak);
    values.warmth = c11(est.caring);
    values.belonging = c11(affinity / 3);
    values.reliance = c11(est.helpful);
    values.familiarity = c01(regard.n / 5);
    const confidence = c01(0.25 + 0.75 * regard.n / (regard.n + 4)) * (evidence.basis === 'witnessed' ? 1 : 0.7);
    putPerspective(space, {
      target: target('person', personId), values, confidence, affect: affectOf(p, regard.felt),
      sourceIds: evidence.ids, at: tick, basis: evidence.basis, observations: Math.max(1, regard.n),
    });
  }
}

function addConceptRelations(w: NativeCivilization, p: NativePerson, space: NativeReasonSpace, tick: number) {
  const sourcesByRef = new Map<string, string[]>();
  const sources = (ref: string) => {
    let ids = sourcesByRef.get(ref);
    if (!ids) { ids = sourcesForSymbol(w, p, ref); sourcesByRef.set(ref, ids); }
    return ids;
  };
  for (const concept of conceptsOf(w, p)) {
    const sourceRefs = sourceIds(sources(concept.a), sources(concept.b));
    if (!sourceRefs.length) continue;
    putLink(space, {
      from: targetForSymbol(w, p, concept.a), relation: concept.r, to: targetForSymbol(w, p, concept.b),
      weight: c01(concept.w / (concept.w + 1)), confidence: c01(0.35 + sourceRefs.length * 0.12),
      sourceIds: sourceRefs, at: tick,
    });
  }
}

function cosine(a: ReasonVector, b: ReasonVector): number {
  let dot = 0, aa = 0, bb = 0;
  for (const axis of REASON_AXES) { dot += a[axis] * b[axis]; aa += a[axis] ** 2; bb += b[axis] ** 2; }
  return aa && bb ? dot / Math.sqrt(aa * bb) : 0;
}

function addEmergentLinks(space: NativeReasonSpace, tick: number) {
  const concepts = space.perspectives.filter(p => p.target.kind === 'concept' && p.sourceIds.length).slice(-8);
  for (let i = 0; i < concepts.length; i++) for (let j = i + 1; j < concepts.length; j++) {
    const a = concepts[i]!, b = concepts[j]!, similarity = cosine(a.values, b.values);
    if (Math.abs(similarity) < 0.72) continue;
    const sources = sourceIds(a.sourceIds, b.sourceIds);
    putLink(space, { from: a.target, relation: similarity > 0 ? 'resembles' : 'opposes', to: b.target, weight: Math.abs(similarity), confidence: Math.min(a.confidence, b.confidence), sourceIds: sources, at: tick });
  }
}

function evidenceClusters(w: NativeCivilization, ids: string[]) {
  return [...new Set(ids.filter(id => !!receiptOf(w, id)))].sort().slice(-REASONS.MAX_CLUSTERS);
}

function addAbstractions(w: NativeCivilization, space: NativeReasonSpace, tick: number) {
  const concepts = space.perspectives.filter(p => p.target.kind === 'concept' && p.sourceIds.length)
    .sort((a, b) => a.target.ref.localeCompare(b.target.ref));
  const parents = concepts.map((_, i) => i), find = (i: number): number => parents[i] === i ? i : (parents[i] = find(parents[i]!));
  for (let i = 0; i < concepts.length; i++) for (let j = i + 1; j < concepts.length; j++) {
    if (cosine(concepts[i]!.values, concepts[j]!.values) >= 0.72) {
      const a = find(i), b = find(j); if (a !== b) parents[b] = a;
    }
  }
  const groups = new Map<number, ReasonPerspective[]>();
  for (let i = 0; i < concepts.length; i++) (groups.get(find(i)) ?? groups.set(find(i), []).get(find(i))!).push(concepts[i]!);
  space.abstractions = [...groups.values()].filter(members => members.length > 1).map(members => {
    const refs = members.map(p => p.target.ref).slice(0, REASONS.MAX_CLUSTERS).sort(), ids = sourceIds(...members.map(p => p.sourceIds));
    const clusters = evidenceClusters(w, ids), values = blank();
    for (const axis of REASON_AXES) values[axis] = members.reduce((sum, p) => sum + p.values[axis], 0) / members.length;
    return {
      id: `abstraction:${refs.join('|')}`, members: refs, values, sourceIds: ids, evidenceClusters: clusters,
      confidence: members.reduce((sum, p) => sum + p.confidence, 0) / members.length,
      provisional: clusters.length < 2, at: tick,
    };
  }).sort((a, b) => b.evidenceClusters.length - a.evidenceClusters.length || b.confidence - a.confidence || a.id.localeCompare(b.id))
    .slice(0, REASONS.MAX_ABSTRACTIONS);
}

function addPrinciplesAndContradictions(w: NativeCivilization, space: NativeReasonSpace, tick: number) {
  const patterns = new Map<string, { topic: ReasonTarget; relation: 'supports' | 'opposes'; links: ReasonLink[] }>();
  const sides = new Map<string, { topic: ReasonTarget; supports: ReasonLink[]; opposes: ReasonLink[] }>();
  for (const link of space.links) {
    if (link.to.kind !== 'concept' || (link.relation !== 'supports' && link.relation !== 'opposes')) continue;
    const patternKey = `${link.relation}:${keyOf(link.to)}`, pattern = patterns.get(patternKey) ?? { topic: link.to, relation: link.relation, links: [] };
    pattern.links.push(link); patterns.set(patternKey, pattern);
    const sidesKey = keyOf(link.to), pair = sides.get(sidesKey) ?? { topic: link.to, supports: [], opposes: [] };
    pair[link.relation].push(link); sides.set(sidesKey, pair);
  }
  space.principles = [...patterns.values()].map(({ topic, relation, links }) => {
    const ids = sourceIds(...links.map(link => link.sourceIds)), clusters = evidenceClusters(w, ids);
    if (!clusters.length) return undefined;
    return {
      id: `principle:${relation}:${keyOf(topic)}`, topic: { ...topic }, relation, sourceIds: ids, evidenceClusters: clusters,
      confidence: Math.min(1, clusters.length / 2) * links.reduce((sum, link) => sum + link.confidence, 0) / links.length,
      status: clusters.length >= 2 ? 'supported' as const : 'provisional' as const, at: tick,
    };
  }).filter((principle): principle is ReasonPrinciple => !!principle)
    .sort((a, b) => Number(b.status === 'supported') - Number(a.status === 'supported') || b.evidenceClusters.length - a.evidenceClusters.length || a.id.localeCompare(b.id))
    .slice(0, REASONS.MAX_PRINCIPLES);

  const existing = new Map((space.contradictions ?? []).map(conflict => [keyOf(conflict.topic), conflict]));
  const found: ReasonContradiction[] = [];
  for (const { topic, supports, opposes } of sides.values()) {
    const supporting = sourceIds(...supports.map(link => link.sourceIds)), opposing = sourceIds(...opposes.map(link => link.sourceIds));
    if (!evidenceClusters(w, supporting).length || !evidenceClusters(w, opposing).length) continue;
    const prior = existing.get(keyOf(topic));
    found.push({
      id: `contradiction:${keyOf(topic)}`, topic: { ...topic },
      supportSourceIds: sourceIds(prior?.supportSourceIds ?? [], supporting),
      opposeSourceIds: sourceIds(prior?.opposeSourceIds ?? [], opposing),
      revisionIds: sourceIds(prior?.revisionIds ?? [], (space.revisions ?? []).filter(revision => keyOf(revision.topic) === keyOf(topic)).map(revision => revision.id)),
      status: 'open', at: tick,
    });
  }
  const updated = new Map(found.map(conflict => [keyOf(conflict.topic), conflict]));
  for (const [key, conflict] of existing) if (!updated.has(key)) updated.set(key, conflict);
  space.contradictions = [...updated.values()].sort((a, b) => b.at - a.at || a.id.localeCompare(b.id)).slice(0, REASONS.MAX_CONTRADICTIONS);
}

/** Persist bounded, evidence-linked interpretations on the resident's slow learning cadence. */
export function stepNativeReasons(w: NativeCivilization, tick: number) {
  if (!REASONS.on || tick % REASONS.EVERY !== 0) return;
  for (const p of w.people) {
    if (p.diedAt !== undefined) continue;
    const prior = p.reasons, cursor = Math.min(p.stories.length, Math.max(0, prior?.storyCursor ?? Math.max(0, p.stories.length - REASONS.STORIES_PER_STEP)));
    const space = ensureReasonSpace(p);
    const end = Math.min(p.stories.length, cursor + REASONS.STORIES_PER_STEP);
    for (const story of p.stories.slice(cursor, end)) addStoryEvidence(w, p, space, story, tick);
    space.storyCursor = end;
    addRegard(w, p, space, tick, personEvidence(w, p));
    addConceptRelations(w, p, space, tick);
    addEmergentLinks(space, tick);
    addAbstractions(w, space, tick);
    addPrinciplesAndContradictions(w, space, tick);
    trim(space);
  }
}

/** Read one resident's current view after applying supported incoming reasons. */
export function reasonedPerspective(w: NativeCivilization, p: NativePerson, ref: string): ReasonPerspective | undefined {
  const space = p.reasons;
  if (!space) return;
  const wanted = targetForRef(w, ref), base = space.perspectives.find(n => keyOf(n.target) === keyOf(wanted));
  if (!base) return;
  let values = { ...base.values }, evidence = [...base.sourceIds];
  for (const link of space.links) {
    if (keyOf(link.to) !== keyOf(base.target)) continue;
    const from = space.perspectives.find(n => keyOf(n.target) === keyOf(link.from));
    if (!from) continue;
    values = transformEvaluation(link.relation, from.values, values, link.weight * link.confidence);
    evidence = sourceIds(evidence, link.sourceIds, from.sourceIds);
  }
  return { ...base, values, sourceIds: evidence };
}

/** What each axis is a judgment of, and the lived causes that bear on it: a view is only voiced with a deed she can point to, so it is her own reasoning from what happened and not a stock verdict. */
const AXIS_OF: Partial<Record<ReasonAxis, { noun: string; causes: string[] }>> = {
  competence: { noun: 'skill', causes: ['failure', 'mastery', 'rivalry'] }, virtue: { noun: 'fairness', causes: ['betrayal', 'kindness', 'shame'] }, power: { noun: 'weight', causes: ['rivalry', 'rejection'] },
  warmth: { noun: 'warmth', causes: ['kindness', 'rejection', 'shame'] }, belonging: { noun: 'a place beside them', causes: ['kindness', 'rejection'] }, reliance: { noun: 'reliance', causes: ['betrayal', 'failure', 'kindness'] },
};

/** A cautious, source-backed sentence for a person the resident has actually encountered. */
export function reasonSpeech(w: NativeCivilization, p: NativePerson, ref: string): { text: string; sourceIds: string[] } | undefined {
  const view = reasonedPerspective(w, p, ref);
  if (!view || view.target.kind !== 'person' || view.basis !== 'witnessed' || view.confidence < 0.2) return;
  const storyIds = new Set(p.stories.map(s => s.id));
  if (!view.sourceIds.some(id => !!receiptOf(w, id) || storyIds.has(id))) return;
  const person = w.people.find(q => q.id === view.target.ref); if (!person) return;
  // the axis she holds most firmly about them for which she can point to something that happened
  const deedFor = (ax: ReasonAxis) => (w.reactions ?? []).filter(r => r.who === p.id && r.ref === person.id && r.what && AXIS_OF[ax]!.causes.includes(r.cause)).sort((a, b) => b.t - a.t)[0];
  const axes = REASON_AXES.filter(a => a !== 'familiarity' && AXIS_OF[a] && Math.abs(view.values[a]) >= 0.25).sort((a, b) => Math.abs(view.values[b]) - Math.abs(view.values[a]));
  for (const axis of axes) { const r = deedFor(axis); if (!r) continue; const deed = deedOf(w, r.cause, r.what, person.name, true); if (!deed) continue;
    const high = view.values[axis] > 0, hedge = view.confidence < 0.45 || lensOf(w, p).reflexivity > 0.75 ? 'I think ' : '', feeling = view.affect.intensity > 0.7 ? (view.affect.valence < 0 ? 'It still sits ill with me. ' : 'I feel it strongly. ') : '';
    return { text: `${feeling}${deed.replace(/^./, c => c.toUpperCase())}, and ${hedge}I put ${high ? 'much' : 'little'} on ${person.name} for ${AXIS_OF[axis]!.noun}.`, sourceIds: view.sourceIds }; }
  return;
}

const ACT_WORDING: Record<ReasonActKind, string> = {
  question: 'asked about', claim: 'spoke of', reason: 'gave a reason concerning',
  challenge: 'challenged what was said about', counterexample: 'pointed to another case concerning', revision: 'changed what they said about',
};
function sourceExists(w: NativeCivilization, p: NativePerson, id: string) {
  return !!receiptOf(w, id) || p.stories.some(story => story.id === id)
    || !!w.mores?.deeds.some(deed => deed.id === id) || !!w.mores?.norms.some(norm => norm.id === id)
    || !!w.codex?.some(text => text.id === id) || w.records.some(record => record.id === id);
}

/** A one-hop, evidence-backed account of what another resident said, not a claim to know their private thoughts. */
export function attributedReasonSpeech(w: NativeCivilization, p: NativePerson, speakerId: string): { text: string; sourceIds: string[] } | undefined {
  const person = w.people.find(candidate => candidate.id === speakerId);
  if (!person) return;
  const view = p.reasons?.attributions?.filter(attribution => attribution.speakerId === speakerId)
    .sort((a, b) => b.confidence - a.confidence || b.at - a.at)[0];
  if (!view || !view.sourceIds.some(id => sourceExists(w, p, id))) return;
  const subject = view.topic.kind === 'person' ? w.people.find(candidate => candidate.id === view.topic.ref)?.name ?? 'that person'
    : view.topic.kind === 'concept' ? 'that custom' : 'that matter';
  const heard = view.basis === 'hearsay' ? `I was told ${person.name} ${ACT_WORDING[view.act]} ${subject}.`
    : view.basis === 'inferred' ? `I think ${person.name} ${ACT_WORDING[view.act]} ${subject}.`
      : `I heard ${person.name} ${ACT_WORDING[view.act]} ${subject}.`;
  const hedge = view.confidence < 0.45 ? 'I may have it wrong, but ' : '';
  return { text: `${hedge}${heard}`, sourceIds: view.sourceIds };
}
