import { referentName } from './native-musing';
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
import { disappointedTelling, lessonLine, pickStance, stanceLines, voiceOf } from './native-voice';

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
  let depth = Math.min(6, 2 + Math.floor(lens.expression.counterfactualDepth * 3 + r() * 2));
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
  const wordy = x.episodicCompression, doubt = lens.methods.skeptical / Object.values(lens.methods).reduce((a, b) => a + b, 0);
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
  const provenance = () => { if (heard) { named(story.fromId); add(pick([' passed this on to me. ', ' is where this telling reaches me from. ', ' told it to me, and I tell it as it came. ', ' gave me this one; I did not see it myself. '])); } };
  // Motive and acute affect (native-voice.ts): inherited courtship/care traits, lived capital and
  // outcome-reinforced speech acts choose why this person speaks; a fresh prediction error overrides.
  const voice = voiceOf(w, p), stance = pickStance(voice, r);
  const sore = voice.affect.type === 'disappointed' && p.diedAt === undefined && !!voice.affect.shock;
  const glad = voice.affect.type === 'elated' && p.diedAt === undefined;
  const lines = stanceLines(voice, stance, e, !heard, pick);
  if (sore) {
    // Compression: halve elaboration, no ornament, horizon contracted to the sunk cost.
    depth = voice.affect.predictionErrorDelta > 0.7 ? 0 : 1;
    if (voice.affect.shock!.episodeId === e.id || r() < 0.55) { for (const s of disappointedTelling(w, p, voice, e, r)) segments.push(s); add(pick(['As for this one: ', 'This, then. ', 'You want this one instead. '])); }
    else add(pick(['Fine. Quickly. ', 'If I must. ', 'Short, then. ']));
  } else if (glad && r() < 0.2) add(pick(['Today I can tell anything gladly. ', 'Things are going right just now - ask away. ', 'Once we get the next one done, I will tell you more. ']), voice.affect.shock?.episodeId);
  // Opening habit of speech, chosen by temperament rather than a fixed template.
  if (!sore && lines.lead && r() < 0.4) add(lines.lead);
  else if (!sore && r() < 0.3) add(pick(bite > 0.5 ? ['Since you ask. ', 'Fine. ', 'You want that one? ', 'Not that it was ever asked of me before. ']
    : trust > 0.6 ? ['Ah, that. ', 'Sit, then. ', 'I like telling this one. ', 'Let me think how it went. ']
    : doubt > 0.2 ? ['As far as I can trust my own memory: ', 'I will say what I can. ', 'Hm. ']
    : ['Well. ', 'Listen. ', 'So. ', 'This one, yes. ']));
  if (focus === 'who') {
    provenance(); say(heard ? 'In that account, ' : pick(['The one I remember beside me was ', 'It was me and ', 'I was paired with '])); named(partner); add('. ');
    say(heard ? 'They tried ' : 'We tried '); form(); place(); add('. ');
  } else if (focus === 'where') {
    if (site) { add(site.name, site.ecologyId); add(pick([' is where it happened. ', ' - that is where it was. ', '. I can still see the ground there. '])); }
    provenance(); say(heard ? 'The work they spoke of was ' : 'What we worked with was '); form(); add('. ');
  } else if (focus === 'when') {
    const earlier = p.stories.find(s => { const old = index.episodes.get(s.episodeId); return old && old.referent === e.referent && old.tick < e.tick; });
    add(earlier ? pick(['This was not the first time the matter reached me. ', 'By then I had met it before. ']) : pick(['This was the first time; I remember it. ', 'This was the first time, as I count it. ']));
    provenance(); say(heard ? 'They were working with ' : 'I was working with '); form(); place(); add('. ');
  } else {
    add(focus === 'why' ? pick(['The part I keep turning over is ', 'What I still cannot settle is ']) : focus === 'how' ? pick(['It is the doing I remember: ', 'My hands remember it better than I do: ']) : pick(['What stays with me is ', 'I keep the shape of ', 'Mostly I remember ']));
    form(); add('. '); provenance();
    if (!heard) { say('I was with '); named(partner); place(); add('. '); }
  }
  // Grounded particulars: repetition count, effort, expectation mismatch, and whether the partner still lives.
  const mine = (index.byPerson.get(heard ? partner : p.id) ?? []).filter(q => q.gameId === e.gameId && q.tick <= e.tick).length;
  if (mine > 1 && r() < 0.6) add(`${pick(['That was the', 'It was the', 'Counting back, it was the'])} ${['', 'first', 'second', 'third', 'fourth', 'fifth'][mine] ?? 'how-many-eth, I lost count,'} time ${heard ? 'they had' : 'I had'} tried it. `, e.id);
  if (e.effort > 0.9 && !e.success && r() < 0.3) add(pick(['It cost a great deal of effort. ', 'It took far longer than it should have. ']), e.id);
  if (e.mismatch && !heard) add(pick(['I was waiting for one sign and got another. ', 'What came back was not what I had been taught to expect. ']), e.expectedId ?? e.id);
  const outcome = heard ? 'they' : 'we';
  const variants = e.response === 'repeat'
    ? [`${outcome} went over it again and again. Getting it the same each time was the point.`, `${outcome} kept at it, the same way each time.`, `${outcome} did it again and again, for the pleasure of it.`]
    : e.success ? [`${outcome} managed to work in step that time.`, `${outcome} got our signs to match; that much went well.`, `and it held - ${outcome} moved as one.`, `${outcome} got it right, for once.`]
    : [`${outcome} could not get our signs to match, and had to start again.`, `${outcome} did not get the signs to agree, and it came to nothing.`, `it came apart in ${heard ? 'their' : 'our'} hands.`, `${outcome} lost the thread halfway and had to start over.`];
  const sentence = sore ? pick(e.success ? [`${outcome} got it done.`, 'It held. Once.'] : [`${outcome} failed.`, 'It came apart.', 'No good.']) : pick(variants);
  add(sentence.charAt(0).toUpperCase() + sentence.slice(1) + ' ', e.id);
  const gone = index.people.get(partner)?.diedAt;
  if (gone !== undefined && gone <= w.ticks && partner !== p.id && r() < 0.7) { person(partner); add(pick([' is gone now. ', ' did not live to see much after. ', ' - dead now, and I am the one left telling it. ']), partner); }
  // The present colours a telling; it is marked as now, never projected back into the event.
  if (sore) { /* acute affect already speaks for the present */ }
  else if ((p.mood ?? 0) < -0.3 && r() < 0.5) add(pick(['I am in no good mood to remember it kindly today. ', 'Things are hard just now, and it shows in how I tell it. ']));
  else if ((p.store ?? 1) < 0.5 && r() < 0.4) add('With so little put by these days, I think of it as work more than anything. ');
  else if ((p.mood ?? 0) > 0.4 && r() < 0.4) add('It is a good memory, mostly. ');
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
  if (!story.explanationHeld) add(pick(['I was shown how, but never why. ', 'Why it was first done that way, nobody told me. ']), e.id);
  if (why) { const phrase = etiologyPhrase(w, why); if (r() < 0.5) { add(pick(['If you want my reason: ', 'My own answer, for what it is worth: '])); add(phrase.replace(/^because /, ''), why.id); } else { add(pick(['I say it is done that way ', 'To my mind it goes like that '])); add(/^because /.test(phrase) ? phrase : `because ${phrase}`, why.id); } add('. '); }
  // Only personally accessible comparison events enter a recursive reading. No omniscient rival lookup.
  const comparisonIds = [...new Set(p.stories.map(s => s.episodeId))].filter(id => id !== e.id && index.episodes.get(id)?.referent === e.referent);
  const comparisonId = comparisonIds[Math.floor(r() * comparisonIds.length)];
  const comparison = comparisonId ? index.episodes.get(comparisonId) : undefined;
  let uncertainty = !story.explanationHeld || heard;
  const used = new Set<string>();
  const other = comparison ? index.people.get(comparison.actor === p.id ? comparison.listener : comparison.actor) : undefined;
  for (let i = 0; i < depth; i++) {
    const m = i === 0 ? method : choose(lens.methods, r);
    if (used.has(m)) continue; used.add(m);
    const ids = [e.id, ...(why ? [why.id] : []), ...(comparison ? [comparison.id] : [])];
    deltas.push({ method: m, operation: OPERATION[m], previous: deltas.length ? deltas.length - 1 : null, sourceIds: ids });
    switch (m) {
      case 'skeptical': add(pick(uncertainty ? ['I can tell it, but I cannot tell you why it works. ', 'Do not take my word as the last one on it. ', 'I tell it; I do not swear to it. '] : ['It worked once. That does not make every explanation of it right. ', 'Once is not proof. ']), e.id); uncertainty = true; break;
      case 'necessitarian': add(pick(e.success ? ['What I care about is that it worked, not who gets the credit. ', 'It worked. I never cared whose idea it was. '] : ['When it goes wrong I look at what we did before I look for someone to blame. ', 'Things fail. I look at the work first, not the person. ']), e.id); break;
      case 'questioning': add(pick(uncertainty ? ['How would I know if I only believe it because I have heard it so often? ', 'How would I even know if I had it wrong? '] : ['Would we get that result again with the same sequence? ', 'I wonder if it would go the same way twice. ', 'Was it the sequence, or was it the day? ']), e.id); break;
      case 'harmonizing': add(comparison && comparison.success !== e.success ? pick(['I have another memory that does not sit neatly beside this one; I would keep both. ', 'Another time it went the other way, and I do not try to make the two agree. ']) : pick(['I would rather agree on what we can than argue over every difference. ', 'There is no need to fight over it. ', 'We each tell it a little differently, and that is fine. ']), comparison?.id ?? e.id); break;
      case 'synthetic': if (comparison && other) { add('It sits beside the time with '); person(other.id); add(pick([', and I look for what the two have in common. ', '; together they make more sense than either alone. ']), comparison.id); } else add(pick(['I take it as a start, not a rule for everywhere. ', 'It is one piece; I keep adding to it. ']), e.id); break;
      case 'dialectical':
        if (comparison) add(comparison.success !== e.success ? pick(['And yet another attempt I remember ended differently. Which part are we leaving out? ', 'But I have seen it go the other way, so something here is missing. ']) : pick(['Another time it went the same way, and that still does not tell me why. ', 'It went the same way again, and still I could not say why. ']), comparison.id);
        else add(pick(['What happened is one thing; what I make of it now is another. ', 'What happened and what I make of it are not the same thing. ']), e.id);
        break;
      case 'hermeneutical': add(pick(!story.explanationHeld ? ['Maybe we only kept the habit and forgot the need behind it. ', 'Maybe all I was handed was the habit, not the reason. '] : ['Every time I hear it, it depends on who is telling it. ', 'It changes a little every time I tell it. ']), e.id); uncertainty = true; break;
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
  if (!sore && r() < 0.55) add(lines.close);
  else if (sore) add(pick(['That is all. ', 'Enough. ', '']));
  else if (r() < 0.35) add(pick(bite > 0.5 ? ['That is all I will say on it. ', 'Make of it what you like. '] : trust > 0.6 ? ['Ask me again some time; it comes out differently. ', 'There, that is how I have it. '] : ['That is how I remember it, anyway. ', 'Or near enough. ']));
  // Preserve boundaries of clickable fragments while using the shared grammar cleanup.
  const clean = segments.map(s => ({ ...s, text: (/^\s/.test(s.text) ? ' ' : '') + cohereResponse(s.text) + (/\s$/.test(s.text) ? ' ' : '') }));
  for (let i = 1; i < clean.length; i++) if (/[.!?,;:]$/.test(clean[i - 1]!.text) && /^[^\s.,;:!?]/.test(clean[i]!.text)) clean[i] = { ...clean[i]!, text: ' ' + clean[i]!.text };
  for (let i = 0, said = ''; i < clean.length; said += clean[i]!.text, i++) if ((!said.trim() || /[.!?]\s*$/.test(said)) && /^\s*[a-z]/.test(clean[i]!.text)) clean[i] = { ...clean[i]!, text: clean[i]!.text.replace(/[a-z]/, c => c.toUpperCase()) };
  return { text: clean.map(s => s.text).join('').trim(), segments: clean, episode: e, game, actor, listener, referent, where,
    reading: { focus, stance, affect: voice.affect.type, beta: lens.beta, deltas, access: access.access, variant, sourceIds: [...new Set([story.id, e.id, ...story.parentIds, ...deltas.flatMap(d => d.sourceIds)])] },
    repertoire: p.stories.length };
}