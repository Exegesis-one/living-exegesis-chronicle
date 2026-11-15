import type { AccountSegment, NativeCivilization, NativePerson, NativeReceipt, NativeStory } from './native-civilization';
import { embodiedReferentPhrase, etiologyPhrase, nativeConcepts } from './native-civilization';
import { observedOperatorCandidates, OPERATORS, type InterpretiveOperator } from './interpretive-operators';
import { readEventThroughLens } from './compression-signature';
import { cognitiveRuntime, equilibrium, planetInputs, regulationW, type Expression } from './grn';
import { express } from './native-temperament';
import { attachOf, resentOf, willOf } from './native-psyche';
import { hash, rng } from './library';
import { cohereResponse } from './coherence';
import type { HermeneuticalMethod } from './hermeneutics';

// Output-only native adapter. Legacy book lenses cannot supply native childhoods, vocabulary
// or motives. Reuse their operations with actual native receipts, genes and interpretation edges.
export type AttentionAxis = 'who' | 'what' | 'when' | 'where' | 'how' | 'why';
export type MemoryOperation = 'omission' | 'conventionalisation' | 'rationalisation' | 'importation';
export interface Habit {
  operator: InterpretiveOperator; exposure: number; reinforcement: number; friction: number;
  weight: number; sourceIds: string[];
}
export interface TestimonyLens {
  expression: Expression; beta: number; attention: Record<AttentionAxis, number>;
  habits: Habit[]; methods: Record<HermeneuticalMethod, number>; sourceIds: string[];
}
export interface ReadingDelta {
  method: HermeneuticalMethod; operation: MemoryOperation; sourceIds: string[];
  previous: number | null; // index into this telling's compact, bounded transformation chain
}
interface WorldIndex {
  episodes: Map<string, NativeReceipt>; people: Map<string, NativePerson>;
  byPerson: Map<string, NativeReceipt[]>; posits: Map<string, NonNullable<NativePerson['posits']>>;
}
const indexes = new WeakMap<NativeCivilization, WorldIndex>();
function indexOf(w: NativeCivilization): WorldIndex {
  const hit = indexes.get(w); if (hit) return hit;
  const out: WorldIndex = { episodes: new Map(), people: new Map(w.people.map(p => [p.id, p])), byPerson: new Map(), posits: new Map() };
  for (const p of w.people) for (const x of p.posits ?? []) {
    const key = `${p.id}|${x.episodeId}`, xs = out.posits.get(key) ?? []; xs.push(x); out.posits.set(key, xs);
  }
  for (const e of w.episodes) {
    out.episodes.set(e.id, e);
    for (const id of new Set([e.actor, e.listener])) { const xs = out.byPerson.get(id) ?? []; xs.push(e); out.byPerson.set(id, xs); }
  }
  for (const xs of out.byPerson.values()) xs.sort((a, b) => a.tick - b.tick || a.id.localeCompare(b.id));
  indexes.set(w, out); return out;
}
const lensCache = new WeakMap<NativeCivilization, WeakMap<NativePerson, TestimonyLens>>();
const clamp = (n: number) => Math.max(0, Math.min(1, n));

/** IAS/GRN expression is modulated by the actual ten descended loci, not a new
 * randomly assigned personality. Mappings are explicit, uncalibrated engine hypotheses. */
export function nativeCognitiveExpression(w: NativeCivilization, p: NativePerson): Expression {
  const t = (l: Parameters<typeof express>[2]) => express(w, p, l);
  const inherited = [t('harvest'), t('size'), t('manipulation'), t('sensing'), t('cohesion'),
    t('flexibility'), t('mobility'), t('memory'), t('branching'), t('cohesion')];
  const W = regulationW(hash(`${w.descent.seed}:${p.ancestorId}`)).map((row, i) => row.map(v => v * (0.5 + (inherited[i] ?? 0.5))));
  const x = equilibrium(planetInputs(w.descent.seed, w.descent.pav), W);
  const keys = Object.keys(x) as (keyof Expression)[];
  return Object.fromEntries(keys.map((key, i) => [key, clamp(0.6 * x[key] + 0.4 * (inherited[i] ?? 0.5))])) as unknown as Expression;
}

/** Read the whole contact history once, retain only sufficient statistics + source
 * pointers. Never save expanded prose or collapse failure into reinforcement. */
export function testimonyLens(w: NativeCivilization, p: NativePerson): TestimonyLens {
  let cache = lensCache.get(w); if (!cache) { cache = new WeakMap(); lensCache.set(w, cache); }
  const hit = cache.get(p); if (hit) return hit;
  const index = indexOf(w), x = nativeCognitiveExpression(w, p);
  const counters = new Map<InterpretiveOperator, Habit>(OPERATORS.map(operator => [operator, { operator, exposure: 0, reinforcement: 0, friction: 0, weight: 0, sourceIds: [] }]));
  const pending = new Map<string, InterpretiveOperator[]>();
  const seen = new Set<string>();
  const expose = (op: InterpretiveOperator, id: string) => { const h = counters.get(op); if (h) { h.exposure++; h.sourceIds.push(id); } };
  for (const e of index.byPerson.get(p.id) ?? []) {
    if (e.tick < (p.bornAt ?? 0) || e.tick > (p.diedAt ?? w.ticks)) continue;
    for (const op of pending.get(e.gameId) ?? []) {
      const h = counters.get(op); if (h) { if (e.success) h.reinforcement++; else h.friction++; h.sourceIds.push(e.id); }
    }
    const observed = observedOperatorCandidates(w, p, e, index.episodes, index.posits.get(`${p.id}|${e.id}`) ?? []);
    for (const op of observed) expose(op, e.id);
    pending.set(e.gameId, observed); seen.add(e.id);
  }
  // A received practice opens only a reachable habit; it is not proof that the pupil used it.
  for (const s of p.stories) if (s.kind === 'received') {
    const event = index.episodes.get(s.episodeId), teacher = index.people.get(s.fromId);
    const contact = s.parentIds.map(id => index.episodes.get(id)).find(e => e && (e.actor === p.id || e.listener === p.id) && e.tick >= (event?.tick ?? Infinity));
    if (!event || !teacher || !contact || contact.tick > (p.diedAt ?? w.ticks)) continue;
    for (const op of observedOperatorCandidates(w, teacher, event, index.episodes, index.posits.get(`${teacher.id}|${event.id}`) ?? [])) expose(op, contact.id);
    if (!s.explanationHeld) expose('Ritual Preservation', contact.id);
  }
  for (const t of w.takings ?? []) if (t.hostId === p.id) expose('Genealogical Suspicion', t.id);
  const habits = [...counters.values()].map(h => ({ ...h, sourceIds: [...new Set(h.sourceIds)],
    weight: h.exposure ? Math.max(0, Math.log1p(h.exposure) + 0.4 * Math.log1p(h.reinforcement) - 0.55 * Math.log1p(h.friction)) : 0 }));
  const h = (op: InterpretiveOperator) => habits.find(v => v.operator === op)?.weight ?? 0;
  const trust = attachOf(p), grievance = resentOf(p), will = willOf(w, p);
  const attention = { who: x.recursiveToM + grievance + (1 - trust), what: x.sensoryAcuity + (p.scars ?? 0) / (1 + (p.scars ?? 0)),
    when: x.episodicCompression + Math.log1p(seen.size) / 10, where: x.spatialMetricResolution,
    how: x.effectorDexterity + (p.craft ?? 0), why: x.counterfactualDepth + x.sensorimotorPlasticity };
  const methods = { skeptical: 0.1 + (1 - trust) + h('Qualification') + h('Genealogical Suspicion'),
    synthetic: 0.1 + x.sensorimotorPlasticity + h('Authority Substitution'),
    dialectical: 0.1 + grievance + will + h('Qualification'),
    necessitarian: 0.1 + (p.craft ?? 0) + h('Radical Empiricism'),
    questioning: 0.1 + x.counterfactualDepth + h('Qualification'),
    harmonizing: 0.1 + trust + h('Authority Substitution'),
    hermeneutical: 0.1 + x.episodicCompression + h('Ritual Preservation') + h('Return to Origins') };
  const result = { expression: x, beta: cognitiveRuntime(x).beta, attention, habits, methods, sourceIds: [...seen] };
  cache.set(p, result); return result;
}
function choose<K extends string>(weights: Record<K, number>, r: () => number): K {
  const entries = Object.entries(weights) as [K, number][];
  let cursor = r() * entries.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [key, weight] of entries) { cursor -= weight; if (cursor <= 0) return key; }
  return entries[0]?.[0] as K;
}
const OPERATION: Record<HermeneuticalMethod, MemoryOperation> = { skeptical: 'omission', synthetic: 'conventionalisation',
  dialectical: 'importation', necessitarian: 'rationalisation', questioning: 'omission', harmonizing: 'conventionalisation', hermeneutical: 'rationalisation' };

export function renderNativeTestimony(w: NativeCivilization, p: NativePerson, story: NativeStory, variant = 0) {
  const index = indexOf(w), e = index.episodes.get(story.episodeId);
  // A supplied story is not itself authority to fabricate personal access.
  if (!e || !p.stories.some(s => s.id === story.id && s.episodeId === e.id)) return null;
  const access = readEventThroughLens(w, p, e, index.episodes); if (!access) return null;
  const lens = testimonyLens(w, p), r = rng(hash(`${w.descent.seed}:${p.id}:${story.id}:telling:${Math.max(0, Math.floor(variant))}`));
  const focus = choose(lens.attention, r), method = choose(lens.methods, r);
  const depth = Math.min(6, 2 + Math.floor(lens.expression.counterfactualDepth * 3 + r() * 2));
  const deltas: ReadingDelta[] = [], segments: AccountSegment[] = [];
  const add = (text: string, target?: string) => segments.push(target ? { text, target } : { text });
  const name = (id: string) => index.people.get(id)?.name ?? 'someone whose name I no longer have';
  const person = (id: string) => add(id === p.id ? 'I' : name(id), id);
  const concepts = nativeConcepts(w), concept = concepts.get(e.referent);
  const actor = index.people.get(e.actor), listener = index.people.get(e.listener);
  // Historical site is preferred; don't relocate an old episode to a later home.
  const site = w.sites.find(s => s.id === (e.siteId ?? e.visitSiteId));
  const where = site?.name ?? '', game = w.practices.find(g => g.id === e.gameId);
  const referent = w.descent.lexicon.find(l => l.referent === e.referent);
  const heard = story.kind === 'received', partner = p.id === e.actor ? e.listener : e.actor;
  const form = () => add(story.retainedForm.join(' ') || embodiedReferentPhrase(w, p.id, e.referent, concept), e.id);
  const place = () => { if (site) { add(' at '); add(site.name, site.ecologyId); } };
  const provenance = () => { if (heard) { person(story.fromId); add(r() < 0.5 ? ' passed this on to me. ' : ' is where this telling reaches me from. '); } };
  if (focus === 'who') {
    provenance(); add(heard ? 'In that account, ' : 'The one I remember beside me was '); person(partner); add('. ');
    add(heard ? 'They tried ' : 'We tried '); form(); place(); add('. ');
  } else if (focus === 'where') {
    if (site) { add(site.name, site.ecologyId); add(' is where I place this memory. '); }
    provenance(); add(heard ? 'The work they spoke of was ' : 'What we worked with was '); form(); add('. ');
  } else if (focus === 'when') {
    const earlier = p.stories.find(s => { const old = index.episodes.get(s.episodeId); return old && old.referent === e.referent && old.tick < e.tick; });
    add(earlier ? 'This was not the first time the matter reached me. ' : 'This is one beginning I can still point to. ');
    provenance(); add(heard ? 'They were working with ' : 'I was working with '); form(); place(); add('. ');
  } else {
    add(focus === 'why' ? 'The part I keep turning over is ' : focus === 'how' ? 'It is the doing I remember: ' : 'What stays with me is ');
    form(); add('. '); provenance();
    if (!heard) { add('I was with '); person(partner); place(); add('. '); }
  }
  const outcome = heard ? 'they' : 'we';
  const variants = e.response === 'repeat'
    ? [`${outcome} went back over the sequence; repetition was the measure, not a different result.`, `${outcome} kept the sequence going. What counted there was repeating it.`]
    : e.success ? [`${outcome} managed to work in step that time.`, `${outcome} found a way to coordinate; that much went well.`]
    : [`${outcome} failed to work in step. The sequence had to be repaired.`, `${outcome} did not get the signs to agree; the attempt failed.`];
  const sentence = variants[Math.floor(r() * variants.length)] ?? variants[0] ?? '';
  add(sentence.charAt(0).toUpperCase() + sentence.slice(1) + ' ', e.id);
  const posits = (p.posits ?? []).filter(x => x.episodeId === e.id);
  const posit = posits[Math.floor(r() * posits.length)];
  if (posit) {
    if (posit.aboutId === p.id) add(posit.state === 'unattending' ? 'I think I had stopped attending. ' : 'I think I was clinging to the first form I learned. ', posit.id);
    else {
      add(heard ? 'My reading of the telling is that ' : 'Looking back, I think '); person(posit.aboutId);
      const readings = { 'kept-other-way': ' had another learned form in mind', unattending: ' was attending somewhere else',
        'came-to-trust': ' had begun trusting the work', 'knows-the-work': ' understood the work', delights: ' cared for the repetition itself' };
      add(`${readings[posit.state]}. `, posit.id);
      if (posit.teacherId === p.id) add('I can hear my own earlier reading in that. ', posit.id);
      else if (posit.teacherId) { add('That reading carries something from '); person(posit.teacherId); add('. '); }
    }
  }
  const why = (p.etiologies ?? []).find(x => x.practiceId === e.gameId && x.grounds.length && x.grounds.every(id => index.episodes.has(id)));
  if (!story.explanationHeld) add('The form reached me, but its first reason did not. ', e.id);
  if (why) { add('The reason I give now is my own: '); add(etiologyPhrase(w, why).replace(/^because /, ''), why.id); add('. '); }
  // Only personally accessible comparison events enter a recursive reading. No omniscient rival lookup.
  const comparisonIds = [...new Set(p.stories.map(s => s.episodeId))].filter(id => id !== e.id && index.episodes.get(id)?.referent === e.referent);
  const comparisonId = comparisonIds[Math.floor(r() * comparisonIds.length)];
  const comparison = comparisonId ? index.episodes.get(comparisonId) : undefined;
  let uncertainty = !story.explanationHeld || heard;
  const used = new Set<string>();
  for (let i = 0; i < depth; i++) {
    const m = i === 0 ? method : choose(lens.methods, r);
    if (used.has(m)) continue; used.add(m);
    const ids = [e.id, ...(why ? [why.id] : []), ...(comparison ? [comparison.id] : [])];
    deltas.push({ method: m, operation: OPERATION[m], previous: deltas.length ? deltas.length - 1 : null, sourceIds: ids });
    switch (m) {
      case 'skeptical': add(uncertainty ? 'I can repeat an account without being certain of its reason. ' : 'That it worked once does not settle every reason offered for it. ', e.id); uncertainty = true; break;
      case 'necessitarian': add(e.success ? 'For me the useful part is how the work held together, not whom to praise. ' : 'I keep coming back to the failed coordination before I look for anyone to blame. ', e.id); break;
      case 'questioning': add(uncertainty ? 'What would let me distinguish a reason from a familiar telling? ' : 'Would we get that result again with the same sequence? ', e.id); break;
      case 'harmonizing': add(comparison && comparison.success !== e.success ? 'I have another memory that does not sit neatly beside this one; I would keep both. ' : 'I would rather keep the parts we can share than make every difference a quarrel. ', comparison?.id ?? e.id); break;
      case 'synthetic': add(comparison ? 'I put it beside another account of the same thing, looking for what carries between them. ' : 'I use this as a starting point, not a rule for every place. ', comparison?.id ?? e.id); break;
      case 'dialectical':
        if (comparison) add(comparison.success !== e.success ? 'And yet another attempt I remember ended differently. Which part are we leaving out? ' : 'Another account returns to the same result, but agreement alone cannot tell me why. ', comparison.id);
        else add('There is a difference between what happened and the sense I make of it now. ', e.id);
        break;
      case 'hermeneutical': add(!story.explanationHeld ? 'Perhaps what survived was the way of telling, rather than what first made it necessary. ' : 'Each time I return to it, I notice how much the teller shapes what I take from it. ', e.id); uncertainty = true; break;
    }
    // Reconstructive agency is a hypothetical transformation, never a new witness or event.
    if (lens.beta / 4 > r() && m === 'dialectical' && posit && posit.aboutId !== p.id) {
      add('Sometimes I imagine '); person(posit.aboutId); add(' meant the difference, rather than stumbled into it. That is a suspicion I add, not something I saw. ', posit.id);
    }
    if (lens.beta / 4 > r() && m === 'hermeneutical' && why) {
      add('In a more fanciful telling, '); add(embodiedReferentPhrase(w, p.id, e.referent, concept), e.referent);
      add(' seems to insist on its own way. I give it a will in the story; I cannot prove it has one. ');
    }
  }
  // Preserve boundaries of clickable fragments while using the shared grammar cleanup.
  const clean = segments.map(s => ({ ...s, text: (/^\s/.test(s.text) ? ' ' : '') + cohereResponse(s.text) + (/\s$/.test(s.text) ? ' ' : '') }));
  return { text: clean.map(s => s.text).join('').trim(), segments: clean, episode: e, game, actor, listener, referent, where,
    reading: { focus, beta: lens.beta, deltas, access: access.access, variant, sourceIds: [...new Set([story.id, e.id, ...story.parentIds, ...deltas.flatMap(d => d.sourceIds)])] },
    repertoire: p.stories.length };
}