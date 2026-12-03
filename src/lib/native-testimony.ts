import { referentName } from './native-musing';
import type { AccountSegment, NativeCivilization, NativePerson, NativeReceipt, NativeStory } from './native-civilization';
import { embodiedReferentPhrase, etiologyPhrase, nativeConcepts, plainThing } from './native-civilization';
import { observedOperatorCandidates, OPERATORS, type InterpretiveOperator } from './interpretive-operators';
import { readEventThroughLens } from './compression-signature';
import { cognitiveRuntime, equilibrium, planetInputs, regulationW, type Expression } from './grn';
import { express } from './native-temperament';
import { attachOf, resentOf, willOf } from './native-psyche';
import { hash, rng } from './library';
import { cohereResponse } from './coherence';
import type { HermeneuticalMethod } from './hermeneutics';
import { thingName, disappointedTelling, lessonLine, pickStance, stanceLines, voiceOf } from './native-voice';
import { regardOf } from './native-regard';
import { counselSourceId, type Counsel } from './native-counsel';

// Output-only native adapter. Legacy book lenses cannot supply native childhoods, vocabulary
// or motives. Reuse their operations with actual native receipts, genes and interpretation edges.
export type AttentionAxis = 'who' | 'what' | 'when' | 'where' | 'how' | 'why';
export type MemoryOperation = 'omission' | 'conventionalisation' | 'rationalisation' | 'importation';
export interface Habit {
  operator: InterpretiveOperator; exposure: number; reinforcement: number; friction: number;
  weight: number; sourceIds: string[];
}
export interface ProblemSolvingLens {
  domains: number; retained: number; revisions: number; borrowed: number; combined: number;
  experiments: number; failedExperiments: number; counsel: number; adviceBetter: number; adviceWorse: number; sourceIds: string[];
}
export interface TestimonyLens {
  expression: Expression; beta: number; attention: Record<AttentionAxis, number>;
  habits: Habit[]; problemSolving: ProblemSolvingLens;
  methods: Record<HermeneuticalMethod, number>; sourceIds: string[];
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
  const counsel = (w.counsel ?? []).filter(c => (c.asker === p.id || c.advisor === p.id) && c.t >= (p.bornAt ?? 0) && c.t <= (p.diedAt ?? w.ticks));
  const tech = p.tech ?? [], personIds = new Set(w.people.map(q => q.id));
  const experiments = (p.dayRing ?? []).filter(x => x.kind === 'refine' || x.kind === 'refine-fail');
  const problemSolving: ProblemSolvingLens = {
    domains: new Set(tech.map(t => t.domain)).size,
    retained: tech.length,
    revisions: tech.filter(t => t.gen > 0 && !!t.from && !personIds.has(t.from) && !t.mix).length,
    borrowed: tech.filter(t => !!t.far || (!!t.from && personIds.has(t.from))).length,
    combined: tech.filter(t => !!t.mix).length,
    experiments: experiments.length,
    failedExperiments: experiments.filter(x => x.kind === 'refine-fail').length,
    counsel: counsel.length,
    adviceBetter: counsel.filter(c => c.result === 'better').length,
    adviceWorse: counsel.filter(c => c.result === 'worse' || c.result === 'misread').length,
    sourceIds: [...new Set([...tech.map(t => t.id), ...counsel.map(counselSourceId)])],
  };
  const trust = attachOf(p), grievance = resentOf(p), will = willOf(w, p);
  const attention = { who: x.recursiveToM + grievance + (1 - trust), what: x.sensoryAcuity + (p.scars ?? 0) / (1 + (p.scars ?? 0)),
    when: x.episodicCompression + Math.log1p(seen.size) / 10, where: x.spatialMetricResolution,
    how: x.effectorDexterity + (p.craft ?? 0) + Math.log1p(problemSolving.retained + problemSolving.revisions + problemSolving.experiments) / 8,
    why: x.counterfactualDepth + x.sensorimotorPlasticity + Math.log1p(problemSolving.adviceWorse + problemSolving.revisions + problemSolving.failedExperiments) / 8 };
  attention.who += Math.log1p(problemSolving.counsel) / 8;
  const methods = { skeptical: 0.1 + (1 - trust) + h('Qualification') + h('Genealogical Suspicion') + Math.log1p(problemSolving.adviceWorse + problemSolving.failedExperiments) / 5,
    synthetic: 0.1 + x.sensorimotorPlasticity + h('Authority Substitution') + Math.log1p(problemSolving.combined) / 5,
    dialectical: 0.1 + grievance + will + h('Qualification') + Math.log1p(problemSolving.adviceWorse) / 5,
    necessitarian: 0.1 + (p.craft ?? 0) + h('Radical Empiricism') + Math.log1p(problemSolving.revisions) / 5,
    questioning: 0.1 + x.counterfactualDepth + h('Qualification') + Math.log1p(problemSolving.counsel + problemSolving.experiments) / 5,
    harmonizing: 0.1 + trust + h('Authority Substitution') + Math.log1p(problemSolving.adviceBetter) / 5,
    hermeneutical: 0.1 + x.episodicCompression + h('Ritual Preservation') + h('Return to Origins') };
  const result = { expression: x, beta: cognitiveRuntime(x).beta, attention, habits, problemSolving, methods, sourceIds: [...seen] };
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

function historyThread(w: NativeCivilization, p: NativePerson, event: NativeReceipt, index: WorldIndex, partner: string) {
  if (event.actor !== p.id && event.listener !== p.id) return undefined;
  const held = new Set(p.stories.map(s => s.episodeId));
  const lived = (index.byPerson.get(p.id) ?? []).filter(x => x.id !== event.id && held.has(x.id) && x.tick <= (p.diedAt ?? w.ticks));
  const shared = lived.filter(x => x.actor === partner || x.listener === partner);
  const sameWork = lived.filter(x => x.gameId === event.gameId && x.referent === event.referent);
  const scope = shared.length >= 2 ? 'relationship' : sameWork.length >= 2 ? 'work' : lived.length >= 4 ? 'life' : undefined;
  if (!scope) return undefined;
  const events = scope === 'relationship' ? shared : scope === 'work' ? sameWork : lived;
  return { scope, events: [...events, event].sort((a, b) => a.tick - b.tick || a.id.localeCompare(b.id)) };
}

function counselThread(w: NativeCivilization, p: NativePerson, partner: string) {
  return (w.counsel ?? []).filter(c => c.t >= (p.bornAt ?? 0) && c.t <= (p.diedAt ?? w.ticks) &&
    ((c.asker === p.id && c.advisor === partner) || (c.advisor === p.id && c.asker === partner)))
    .sort((a, b) => a.t - b.t || counselSourceId(a).localeCompare(counselSourceId(b)));
}

/** How freely a person tells. Off, a telling carries the doubts its teller's lens gives it (I did not see it, why it worked I cannot say, would it hold a second time). On, she tells it and holds it true as told: belief comes first, and doubt is for a later reading, not the first telling. A read-time setting; no world is changed. */
export const TELLING = { free: false };
export function renderNativeTestimony(w: NativeCivilization, p: NativePerson, story: NativeStory, variant = 0) {
  const index = indexOf(w), e = index.episodes.get(story.episodeId);
  // A supplied story is not itself authority to fabricate personal access.
  if (!e || !p.stories.some(s => s.id === story.id && s.episodeId === e.id)) return null;
  const access = readEventThroughLens(w, p, e, index.episodes); if (!access) return null;
  const lens = testimonyLens(w, p), r = rng(hash(`${w.descent.seed}:${p.id}:${story.id}:telling:${Math.max(0, Math.floor(variant))}`));
  const focus = choose(lens.attention, r), method = choose(lens.methods, r);
  let depth = TELLING.free ? 0 : Math.min(1, Math.floor(lens.expression.counterfactualDepth * 2 + r() * 1.5));
  const deltas: ReadingDelta[] = [], segments: AccountSegment[] = [], historyIds: string[] = [];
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
  // The first mention gives the word AND what it is of (read from the concept and the speaker's own handling of it); later mentions use the word alone, so a telling is about something, not just a sound.
  let described = false;
  const form = () => {
    const word = story.retainedForm.join(' '), thing = embodiedReferentPhrase(w, p.id, e.referent, concept);
    if (!word) { add(thing, e.id); described = true; return; }
    add(word, e.id);
    if (!described && thing && concept) { described = true; add(`, ${pick([`which is ${thing}`, `by which I mean ${thing}`, `${thing}`])}`, e.id); }
  };
  const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)] ?? xs[0]!;
  // Voice: the same inherited expression and life that weight attention also shape how a person talks.
  const x = lens.expression, trust = attachOf(p), bite = resentOf(p);
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1), wordy = x.episodicCompression, doubt = lens.methods.skeptical / Object.values(lens.methods).reduce((a, b) => a + b, 0);
  let fuse = false;
  const say = (text: string, target?: string) => {
    // Fusing joins thoughts the way a talkative person runs sentences together; it never changes content.
    if (fuse && /^(We|They|I) /.test(text)) {
      const last = segments[segments.length - 1];
      if (last && !last.target && /\. $/.test(last.text)) { last.text = last.text.replace(/\. $/, pick([', and ', '; ', ' - and then '])); text = text.replace(/^(We|They)/, m => m.toLowerCase()); }
    }
    fuse = r() < wordy * 0.55; add(text, target);
  };
  const place = () => { if (site) { add(' at '); add(site.name, site.ecologyId); } };
  // Kinship from real parent edges only.
  const kinOf = (id: string) => {
    const o = index.people.get(id); if (!o || id === p.id) return '';
    if (o.parentIds?.includes(p.id)) return 'my own child';
    if (p.parentIds?.includes(id)) return o.sex === 'female' ? 'my mother' : o.sex === 'male' ? 'my father' : 'the one I was budded from';
    if (p.parentIds?.length && o.parentIds?.some(q => p.parentIds!.includes(q))) return o.sex === 'clone' ? 'my line-twin' : 'my sibling';
    return '';
  };
  const named = (id: string) => { person(id); const k = kinOf(id); if (k) add(`, ${k},`); };
  const provenance = () => { if (heard) { named(story.fromId); if (TELLING.free) { add(pick([' told it to me, and I tell it as it was told. ', ' gave me this, and I hold it true. '])); return; } add(pick([' told me what follows; I was not there. ', ' passed this on to me; I did not see it myself. '])); } };
  // Motive and acute affect (native-voice.ts): inherited courtship/care traits, lived capital and
  // outcome-reinforced speech acts choose why this person speaks; a fresh prediction error overrides.
  const voice = voiceOf(w, p), stance = pickStance(voice, r);
  const sore = voice.affect.type === 'disappointed' && p.diedAt === undefined && !!voice.affect.shock;
  const glad = voice.affect.type === 'elated' && p.diedAt === undefined;
  let told = false;
  if (sore) {
    // Compression: halve elaboration, no ornament, horizon contracted to the sunk cost.
    depth = voice.affect.predictionErrorDelta > 0.7 ? 0 : 1;
    if (voice.affect.shock!.episodeId === e.id) { told = true; for (const s of disappointedTelling(w, p, voice, e, r)) segments.push(s); }
  }
  // The contact itself, said so that someone could act on it: who said what to whom, where, what came of it, and what to do about it.
  const A = e.actor, L = e.listener;
  const sayName = (id: string, obj = false) => { if (id === p.id) add(obj ? 'me' : 'I'); else person(id); };
  const thingFull = e.referent.startsWith('life:') ? referentName(w, p, e.referent, true, r) : embodiedReferentPhrase(w, p.id, e.referent, concept);
  const thingShort = e.referent.startsWith('life:') ? referentName(w, p, e.referent, false, r) : plainThing(thingFull);
  const sign = story.retainedForm.some(t => t.includes('@')), T = story.retainedForm.length ? (sign ? `the sign for ${thingShort}` : `"${story.retainedForm.join(' ')}"`) : thingShort, say_ = sign ? 'make' : 'say';
  const heardAs = e.received?.length ? (e.received.some(t => t.includes('@')) ? 'a sign I did not know' : `"${e.received.join(' ')}"`) : '', sameWord = !!heardAs && !!story.retainedForm.length && heardAs === T;
  const first = (id: string) => (id === p.id ? 'I' : name(id)), they = heard ? 'They' : 'We', them = heard ? 'them' : 'us';
  if (!told) {
  if (focus === 'when') {
    const earlier = p.stories.find(s => { const old = index.episodes.get(s.episodeId); return old && old.referent === e.referent && old.tick < e.tick; });
    if (earlier) add(`${heard ? 'They' : 'I'} had dealt with ${thingShort} before this. `, e.id);
  }
  provenance();
  if (site) { add('At '); add(site.name, site.ecologyId); add(', '); }
  sayName(A); add(story.retainedForm.length ? (sign ? ' made ' : ' said ') : ' showed ', e.id);
  if (story.retainedForm.length) { add(T, e.id); add(' to '); sayName(L, true); if (!sign) { add(', meaning '); add(thingFull, e.referent); } add('. '); }
  else { sayName(L, true); add(' '); add(thingFull, e.referent); add('. '); }
  if (e.success) {
    sayName(L); add(pick([' understood and did as asked. ', ' knew what was meant and acted on it. ']), e.id);
    add(e.response === 'repair' ? 'The word had slipped between them before; this time it held. ' : e.response === 'coordinate' ? `From then on ${heard ? 'the two of them' : first(A) === 'I' ? 'we' : 'the two of us'} used that word for ${thingShort}, and for nothing else. ` : `${they} went over the word until neither of ${them} said it wrong. `, e.id);
    if (e.outcome > 0) add(`The work came out right, and there was more laid by afterwards. `, e.id);
  } else {
    sayName(L);
    add(sameWord ? ' heard the word plainly but had nothing in mind for it. ' : heardAs ? ` heard ${heardAs} and took it for something else. ` : ' took it for something else. ', e.id);
    add(e.response === 'repair' ? `${they} went back over the word to mend it, and that cost another day. ` : e.response === 'coordinate' ? `${they} agreed to settle on one word between ${them} before trying again. ` : `${they} tried the same word again and got the same wrong answer. `, e.id);
    if (e.outcome < 0) { sayName(L); add(' came away worse for it. ', e.id); }
  }
  const mine = (index.byPerson.get(heard ? partner : p.id) ?? []).filter(q => q.gameId === e.gameId && q.tick <= e.tick).length;
  if (mine > 1 && r() < 0.6) add(`${heard ? 'They' : first(A) === 'I' ? 'I' : 'We'} had tried it ${mine === 2 ? 'twice' : `${mine} times`} by then. `, e.id);
  // What the one listening should do with this.
  if (story.retainedForm.length) {
    if (e.success) { add(`To ask for ${thingShort}, ${say_} ${T} to `); sayName(L, true); if (site) { add(' at '); add(site.name, site.ecologyId); } add('. ', e.id); }
    else { add(`Do not ${say_} ${T} to `); sayName(L, true); add(sameWord ? ` until ${L === p.id ? 'I have' : 'they have'} been shown the thing itself. ` : ` until ${L === p.id ? 'I stop' : 'they stop'} hearing ${heardAs || 'something else'}. `, e.id); }
  }
  const thread = historyThread(w, p, e, index, partner);
  if (thread) {
    const first = thread.events[0]!, last = thread.events[thread.events.length - 1]!;
    const successes = thread.events.filter(x => x.success).length, failures = thread.events.length - successes;
    historyIds.push(...thread.events.map(x => x.id));
    if (thread.scope === 'relationship') {
      add(`I remember ${thread.events.length} times working with `, first.id); person(partner);
      add(`: ${successes} went well and ${failures} did not. `, last.id);
      const impression = regardOf(p, partner);
      if (impression && impression.n >= 3 && impression.est.honest > 0.35) {
        add('After all that, my own impression is that ', last.id); person(partner); add(' keeps their word with me. ', partner);
      } else if (impression && impression.n >= 3 && impression.est.honest < -0.35) {
        add('After all that, I still check what ', last.id); person(partner); add(' tells me before I act on it. ', partner);
      }
    } else if (thread.scope === 'work') {
      add(`Across ${thread.events.length} remembered attempts at this work, ${successes} held and ${failures} did not. `, last.id);
    } else {
      const partners = new Set(thread.events.map(x => x.actor === p.id ? x.listener : x.actor));
      const firstPartner = first.actor === p.id ? first.listener : first.actor;
      const lastPartner = last.actor === p.id ? last.listener : last.actor;
      add(`I have kept ${thread.events.length} remembered contacts across ${partners.size} people. `, first.id);
      add('The earliest I remember was with ', first.id); person(firstPartner);
      add(first.success ? ', and it went well. ' : ', and it came to nothing. ', first.id);
      if (last.id !== first.id) {
        add('The most recent was with ', last.id); person(lastPartner);
        add(last.success ? ', and we made it work. ' : ', and it went wrong. ', last.id);
      }
      const byPartner = new Map<string, NativeReceipt[]>();
      for (const contact of thread.events) {
        const id = contact.actor === p.id ? contact.listener : contact.actor;
        const contacts = byPartner.get(id);
        if (contacts) contacts.push(contact);
        else byPartner.set(id, [contact]);
      }
      const familiar = [...byPartner.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))[0];
      if (familiar && familiar[1].length >= 3) {
        const [id, contacts] = familiar, firstTogether = contacts[0]!, lastTogether = contacts[contacts.length - 1]!;
        add('I worked most often with ', firstTogether.id); person(id);
        add(`; I remember ${contacts.length} contacts between us. `, lastTogether.id);
        add(firstTogether.success ? 'Our first work held. ' : 'Our first work came to nothing. ', firstTogether.id);
        if (lastTogether.id !== firstTogether.id) add(lastTogether.success ? 'The latest held too. ' : 'The latest went wrong. ', lastTogether.id);
        const impression = regardOf(p, id);
        if (impression && impression.n >= 3 && impression.est.honest > 0.35) {
          add('My impression now is that ', lastTogether.id); person(id); add(' keeps their word. ', id);
        } else if (impression && impression.n >= 3 && impression.est.honest < -0.35) {
          add('My impression now is that ', lastTogether.id); person(id); add(' needs watching before I rely on them. ', id);
        }
      }
    }
    if (thread.scope !== 'life') add(thread.scope === 'relationship'
      ? first.success ? 'Our first shared work held. ' : 'Our first shared work came to nothing. '
      : first.success ? 'My first attempt at this work held. ' : 'My first attempt at this work came to nothing. ', first.id);
    if (thread.scope !== 'life' && last.id !== first.id) add(thread.scope === 'relationship'
      ? last.success ? 'By the most recent time, we made it work again. ' : 'By the most recent time, it had gone wrong again. '
      : last.success ? 'By the most recent attempt, it held again. ' : 'By the most recent attempt, it failed again. ', last.id);
    if (thread.scope === 'life' && first.success !== last.success) add('I keep both ends of that history in mind. ', last.id);
  }
  }
  if (focus === 'who' || focus === 'how' || focus === 'why') {
    const counsel = counselThread(w, p, partner);
    if (counsel.length) {
      const selected = counsel.length > 1 ? [counsel[0]!, counsel[counsel.length - 1]!] : [counsel[0]!];
      historyIds.push(...selected.map(counselSourceId));
      const describe = (c: Counsel) => {
        const asker = c.asker === p.id, other = name(partner), problem = `the problem called "${c.problem}"`, way = c.name ? `"${c.name}"` : asker ? 'their way' : 'my way';
        let action: string;
        if (c.outcome === 'withheld') action = asker ? `When ${problem} troubled me, ${other} kept ${way} from me` : `When ${problem} troubled ${other}, I kept ${way} back`;
        else if (c.outcome === 'misled') action = asker ? `For ${problem}, ${other} sent me toward ${way}` : `For ${problem}, I sent ${other} toward ${way}`;
        else if (c.outcome === 'refused') action = asker ? `I refused ${way} from ${other} for ${problem}` : `${other} refused my ${way} for ${problem}`;
        else if (c.outcome === 'joined') action = `For ${problem}, we joined our ways in ${c.name ? `"${c.name}"` : 'a shared answer'}`;
        else if (c.outcome === 'brought') action = asker ? `For ${problem}, I brought ${way} to ${other}` : `For ${problem}, ${other} brought ${way} to me`;
        else action = asker ? `For ${problem}, I took ${way} from ${other}` : `For ${problem}, ${other} took ${way} from me`;
        const result = c.result === 'better' ? ' and it held better' : c.result === 'worse' ? ' but it came off worse' :
          c.result === 'same' ? ' and it did no better' : c.result === 'misread' ? ' and we found we had misread it' :
          c.outcome === 'took' || c.outcome === 'joined' || c.outcome === 'brought' ? ' and we had not yet judged it' : '';
        return `${action}${result}`;
      };
      add(`I remember this between us: ${describe(selected[0]!)}. `, partner);
      if (selected.length > 1) add(`Later, ${describe(selected[1]!)}. `, partner);
    }
  }
  const gone = index.people.get(partner)?.diedAt;
  if (gone !== undefined && gone <= w.ticks && partner !== p.id && r() < 0.7) { person(partner); add(pick([' is gone now. ', ' did not live to see much after. ', ' - dead now, and I am the one left telling it. ']), partner); }
  // The present colours a telling; it is marked as now, never projected back into the event.
  if (sore) { /* acute affect already speaks for the present */ }
  else if ((p.mood ?? 0) < -0.3 && r() < 0.5) add(`I am in no good mood to remember ${T} kindly today. `);
  else if ((p.store ?? 1) < 0.5 && r() < 0.4) add(`With so little put by these days, I think of ${T} as work more than anything. `);
  else if ((p.mood ?? 0) > 0.4 && r() < 0.4) add(`${cap(T)} is a good memory, mostly. `);
  // A consolidated shock about this thing or partner speaks as dry experience.
  if (!sore && r() < 0.65) for (const s of lessonLine(w, p, voice, [e.referent, partner], pick)) segments.push(s);
  const posits = (p.posits ?? []).filter(x => x.episodeId === e.id);
  const posit = posits[Math.floor(r() * posits.length)];
  if (posit) {
    if (posit.aboutId === p.id) add(pick(posit.state === 'unattending' ? ['I think I had stopped attending. ', 'My mind was somewhere else, I admit. '] : ['I think I was clinging to the first form I learned. ', 'I held on to the old way too long. ']), posit.id);
    else {
      add(heard ? 'My reading of the telling is that ' : pick(['Looking back, I think ', 'If you ask me, ', 'I have always suspected ', 'The way I see it, '])); person(posit.aboutId);
      const readings: Record<string, string[]> = { 'kept-other-way': [' had learned it a different way somewhere else', ' was doing it the way they were taught elsewhere'], unattending: [' had their mind elsewhere', ' was not really with us'],
        'came-to-trust': [' had begun trusting the work', ' was starting to rely on it'], 'knows-the-work': [' understood the work', ' knew exactly what they were doing'], delights: [' just liked doing it over and over', ' simply loved doing it'] };
      add(`${pick(readings[posit.state] ?? [' was up to something I could not make out'])}. `, posit.id);
      if (posit.teacherId === p.id) add('That is how I used to see it, too. ', posit.id);
      else if (posit.teacherId) { add(pick(['I got that way of seeing it from ', 'I had that way of seeing it from '])); person(posit.teacherId); add('. '); }
    }
  }
  const why = (p.etiologies ?? []).find(x => x.practiceId === e.gameId && x.grounds.length && x.grounds.every(id => index.episodes.has(id)));
  if (!TELLING.free && !story.explanationHeld && !why) add(pick(['I was shown how, but never why. ', 'Why it was first done that way, nobody told me. ']), e.id);
  if (why) { const phrase = etiologyPhrase(w, why); if (r() < 0.5) { add(pick(['If you want my reason: ', 'My own answer, for what it is worth: '])); add(phrase.replace(/^because /, ''), why.id); } else { add(pick(['I say it is done that way ', 'To my mind it goes like that '])); add(/^because /.test(phrase) ? phrase : `because ${phrase}`, why.id); } add('. '); }
  // Only personally accessible comparison events enter a recursive reading. No omniscient rival lookup.
  const comparisonIds = [...new Set(p.stories.map(s => s.episodeId))].filter(id => id !== e.id && index.episodes.get(id)?.referent === e.referent);
  const comparisonId = comparisonIds[Math.floor(r() * comparisonIds.length)];
  const comparison = comparisonId ? index.episodes.get(comparisonId) : undefined;
  let uncertainty = !story.explanationHeld || heard;
  const used = new Set<string>();
  const other = comparison ? index.people.get(comparison.actor === p.id ? comparison.listener : comparison.actor) : undefined;
  for (let i = 0; i < (TELLING.free ? 0 : depth); i++) {
    const m = i === 0 ? method : choose(lens.methods, r);
    if (used.has(m)) continue; used.add(m);
    const ids = [e.id, ...(why ? [why.id] : []), ...(comparison ? [comparison.id] : [])];
    deltas.push({ method: m, operation: OPERATION[m], previous: deltas.length ? deltas.length - 1 : null, sourceIds: ids });
    switch (m) {
      case 'skeptical': add(uncertainty ? `I can say what happened with ${T}; I cannot say why it worked. ` : `${cap(T)} worked once, and once is not proof of the reason. `, e.id); uncertainty = true; break;
      case 'necessitarian': add(e.success ? `What matters is that ${T} worked, not whose idea it was. ` : `When ${T} goes wrong I look at what we did first, not at whom to blame. `, e.id); break;
      case 'questioning': add(`Would ${T} bring the same result a second time, or was it only that day? `, e.id); break;
      case 'harmonizing': add(comparison && comparison.success !== e.success ? `Another time with ${T} went the other way, and I keep both times as they were. ` : `There is no need to argue over how each of us tells ${T}. `, comparison?.id ?? e.id); break;
      case 'synthetic': if (comparison && other) { add('The time with '); person(other.id); add(` over ${T} goes beside this one, and I look for what the two share. `, comparison.id); } else add(`I take ${T} as a start, not a rule for everywhere. `, e.id); break;
      case 'dialectical':
        if (comparison) add(comparison.success !== e.success ? `Another time with ${T} ended differently, so something in this telling is missing. ` : `Another time with ${T} went the same way, and I still cannot say why. `, comparison.id);
        else add(`What happened with ${T} and what I make of it now are not the same thing. `, e.id);
        break;
      case 'hermeneutical': add(!story.explanationHeld ? `Maybe all I was handed was the habit of ${T}, not the need behind it. ` : `${cap(T)} changes a little each time I tell it, depending on who is listening. `, e.id); uncertainty = true; break;
    }
    // Reconstructive agency is a hypothetical transformation, never a new witness or event.
    if (lens.beta / 4 > r() && m === 'dialectical' && posit && posit.aboutId !== p.id) {
      add('Sometimes I imagine '); person(posit.aboutId); add(' meant to do it, and did not just stumble on it. I did not see that; I only suspect it. ', posit.id);
    }
    if (lens.beta / 4 > r() && m === 'hermeneutical' && why) {
      add('When I tell it to the young, '); add(e.referent.startsWith('life:') ? referentName(w, p, e.referent, false, r) : embodiedReferentPhrase(w, p.id, e.referent, concept), e.referent);
      add(' has a mind of its own and wants things its way. I know it does not, really. ');
    }
  }
  // Preserve boundaries of clickable fragments while using the shared grammar cleanup.
  const clean = segments.map(s => ({ ...s, text: (/^\s/.test(s.text) ? ' ' : '') + cohereResponse(s.text) + (/\s$/.test(s.text) ? ' ' : '') }));
  for (let i = 1; i < clean.length; i++) if (/[.!?,;:]$/.test(clean[i - 1]!.text) && /^[^\s.,;:!?]/.test(clean[i]!.text)) clean[i] = { ...clean[i]!, text: ' ' + clean[i]!.text };
  for (let i = 0, said = ''; i < clean.length; said += clean[i]!.text, i++) if ((!said.trim() || /[.!?]\s*$/.test(said)) && /^\s*[a-z]/.test(clean[i]!.text)) clean[i] = { ...clean[i]!, text: clean[i]!.text.replace(/[a-z]/, c => c.toUpperCase()) };
  return { text: clean.map(s => s.text).join('').trim(), segments: clean, episode: e, game, actor, listener, referent, where,
    reading: { focus, stance, affect: voice.affect.type, beta: lens.beta, deltas, access: access.access, variant, sourceIds: [...new Set([story.id, e.id, ...story.parentIds, ...historyIds, ...deltas.flatMap(d => d.sourceIds)])] },
    repertoire: p.stories.length };
}