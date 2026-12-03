import type { AccountSegment, NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import { embodiedReferentPhrase, nativeConcepts, plainThing } from './native-civilization';
import { attachOf, resentOf } from './native-psyche';
import { reproductiveMorphology } from './reproductive-morphology';
import { hash, rng } from './library';
import { musing, referentName } from './native-musing';
import { livedInquiry, linkedSpeech, ownContacts, personalAccounts } from './native-lived-speech';

/* Read-time projection of how a native life speaks: acute affect from real prediction errors,
 * consolidated lessons, outcome-reinforced speech acts ("language games") and a motive stance
 * from inherited courtship/care traits plus lived capital. Nothing here is saved; every claim
 * points at real contacts. Thresholds are uncalibrated engine posits (active-inference reading:
 * disappointment = large negative prediction error, F > TAU). */
export const TAU = 0.45;
export type AffectType = 'neutral' | 'disappointed' | 'elated';
export interface Shock { type: Exclude<AffectType, 'neutral'>; delta: number; episodeId: string; targetId: string; referent: string; partnerId: string; tick: number; decayTurns: number; effort: number }
export interface AcuteAffect { type: AffectType; predictionErrorDelta: number; turnsLeft: number; shock?: Shock }
export type SpeechAct = 'boast' | 'warn' | 'ally' | 'accuse' | 'teach' | 'measure';
export type Stance = 'display' | 'protect' | 'ally' | 'police' | 'empiric';
export type Blame = 'external' | 'split' | 'internal';
export type DisclosureLevel = 'open' | 'measured' | 'guarded';
export interface RapportDisposition { openness: number; topics: Record<string, number> }
export interface Voice {
  affect: AcuteAffect; lessons: Shock[]; acts: Record<SpeechAct, { weight: number; sourceIds: string[] }>;
  stances: Record<Stance, number>; blame: Blame; display: number; investment: number; children: string[];
}
const cache = new WeakMap<NativeCivilization, WeakMap<NativePerson, Voice>>();
const ACTS: SpeechAct[] = ['boast', 'warn', 'ally', 'accuse', 'teach', 'measure'];

export function voiceOf(w: NativeCivilization, p: NativePerson): Voice {
  let c = cache.get(w); if (!c) { c = new WeakMap(); cache.set(w, c); }
  const hit = c.get(p); if (hit) return hit;
  const mine = w.episodes.filter(e => (e.actor === p.id || e.listener === p.id) && e.tick <= (p.diedAt ?? w.ticks));
  const trust = attachOf(p), bite = resentOf(p), morph = reproductiveMorphology(w, p);
  const display = morph?.display ?? 0.3, investment = morph?.investment ?? 0.5;
  const children = w.people.filter(o => o.parentIds?.includes(p.id)).map(o => o.id);
  // Blame routing from lived trust/grievance and craft, never a role label.
  const blame: Blame = bite > 0.45 || trust < 0.35 ? 'external' : (p.craft ?? 0) > 0.5 || investment > 0.62 ? 'internal' : 'split';
  const expect = new Map<string, number>(), shocks: Shock[] = [];
  const acts = Object.fromEntries(ACTS.map(a => [a, { weight: 0, sourceIds: [] as string[] }])) as Voice['acts'];
  const reinforce = (a: SpeechAct, by: number, id: string) => { acts[a].weight += by; if (acts[a].sourceIds.length < 12) acts[a].sourceIds.push(id); };
  const soured = new Map<string, string>();
  mine.forEach(e => {
    const partner = e.actor === p.id ? e.listener : e.actor;
    const prior = expect.get(e.gameId) ?? 0.5, realized = e.success ? 1 : 0;
    // A costly attempt sharpens expectation; an easy one barely registers.
    const delta = (prior - realized) * (0.6 + 0.4 * Math.min(1, e.effort));
    expect.set(e.gameId, prior + 0.35 * (realized - prior));
    if (Math.abs(delta) > TAU && e.response !== 'repeat') {
      const type = delta > 0 ? 'disappointed' : 'elated';
      const targetId = type === 'disappointed' && blame === 'external' ? partner : e.referent;
      shocks.push({ type, delta: Math.abs(delta), episodeId: e.id, targetId, referent: e.referent, partnerId: partner, tick: e.tick, effort: e.effort,
        decayTurns: 3 + (hash(`${p.id}:${e.id}:decay`) % 4) });
      if (type === 'disappointed') soured.set(partner, e.id);
    }
    // Speech acts strengthen only when the world rewarded what they would say.
    if (e.success && e.actor === p.id) reinforce(display > 0.5 ? 'boast' : 'teach', 1, e.id);
    if (e.success && soured.has(partner)) { reinforce('ally', 1.5, e.id); soured.delete(partner); }
    else if (!e.success && soured.has(partner) && soured.get(partner) !== e.id) reinforce('accuse', 1.5, e.id);
    if (!e.success && (children.length || investment > 0.55)) reinforce('warn', 1, e.id);
    if (e.mismatch) reinforce('measure', 0.6, e.id);
  });
  // Turns elapsed = later contacts this person took part in; the latest live shock overrides.
  let affect: AcuteAffect = { type: 'neutral', predictionErrorDelta: 0, turnsLeft: 0 };
  const lessons: Shock[] = [];
  for (const s of shocks) {
    const after = mine.filter(e => e.tick > s.tick).length;
    if (after >= s.decayTurns) lessons.push(s);
    else affect = { type: s.type, predictionErrorDelta: s.delta, turnsLeft: s.decayTurns - after, shock: s };
  }
  const lw = (a: SpeechAct) => Math.log1p(acts[a].weight);
  const stances: Record<Stance, number> = {
    display: 0.1 + display * 1.4 + lw('boast') * 0.4 + (morph?.clonal ? -1 : 0),
    protect: 0.1 + investment + children.length * 0.3 + ((p.store ?? 1) < 0.5 ? 0.4 : 0) + lw('warn') * 0.4,
    ally: 0.1 + trust + lw('ally') * 0.5,
    police: 0.1 + bite * 1.5 + (1 - trust) * 0.5 + lw('accuse') * 0.5,
    empiric: 0.1 + (p.craft ?? 0) + (morph?.clonal ? 0.8 : 0) + lw('measure') * 0.4 };
  for (const k of Object.keys(stances) as Stance[]) stances[k] = Math.max(0.02, stances[k]);
  const v: Voice = { affect, lessons: lessons.slice(-24), acts, stances, blame, display, investment, children };
  c.set(p, v); return v;
}

export function pickStance(v: Voice, r: () => number): Stance {
  const e = Object.entries(v.stances) as [Stance, number][];
  let x = r() * e.reduce((s, [, n]) => s + n, 0);
  for (const [k, n] of e) { x -= n; if (x <= 0) return k; }
  return e[0]![0];
}

/** Lead and closing lines a stance adds to a telling of contact `e`. Grounded in the contact's own outcome. */
export function stanceLines(v: Voice, s: Stance, e: NativeReceipt, mine: boolean, pick: <T>(xs: readonly T[]) => T) {
  const ok = e.success;
  const lead: Record<Stance, string[]> = {
    display: ok ? ['Not everyone could have held that. ', 'Mark who kept it going - I did. ', 'They still talk of how I carried that one. '] : ['I stayed with it after anyone else would have walked away. ', 'Say what you like, I did not let go first. '],
    protect: ok ? ['It fed us, and that is what I remember first. ', 'What matters is the young had something from it. '] : ['I think of what it cost the ones who depend on me. ', 'Every wasted day is a day the young go short. '],
    ally: ['I would not tell it without saying who stood beside me. ', 'This one is about who stays when it gets hard. '],
    police: ok ? ['It went well, but watch who took the credit. ', 'Remember who was there, and who only said they were. '] : ['Someone did less than their share that day. ', 'I keep account of these things, because nobody else will. '],
    empiric: ['Leave aside who said what. The work itself is the point. ', 'It is a matter of the material, not of people. '] };
  const close: Record<Stance, string[]> = {
    display: ['Ask anyone there whose hands they watched. ', 'I could do it again, better.'],
    protect: v.children.length ? ['I tell my children to remember it. ', 'Keep the young away from that kind of gamble. '] : ['Someone has to think of who comes after. '],
    ally: ['I would work beside them again. ', 'You do not forget who held on with you. '],
    police: ['I have not forgotten it, and neither should you. ', 'People should know who to rely on. '],
    empiric: ['Try it the same way and see; the material will answer. ', 'Measure it again before you believe anyone, me included. '] };
  return { lead: mine || s !== 'display' ? pick(lead[s]) : '', close: pick(close[s]) };
}

const nameIn = (w: NativeCivilization, id: string) => w.people.find(p => p.id === id)?.name ?? 'someone';
export const thingName = (w: NativeCivilization, p: NativePerson, id: string) => {
  const site = w.sites.find(s => s.id === id || s.ecologyId === id);
  if (site && site.ecologyId === id && !p.known[id]) return site.name;
  // What they have handled is named plainly; what is out of reach, by likeness (native-musing.ts).
  return id.startsWith('life:') ? referentName(w, p, id, true, rng(hash(`${w.descent.seed}:${p.id}:name:${id}`))) : embodiedReferentPhrase(w, p.id, id, nativeConcepts(w).get(id));
};

/** Disappointed testimony: compressed, blame-routed, counterfactual past, sunk cost, detached close. */
export function disappointedTelling(w: NativeCivilization, p: NativePerson, v: Voice, e: NativeReceipt, r: () => number): AccountSegment[] {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)] ?? xs[0]!;
  const segs: AccountSegment[] = [], add = (text: string, target?: string) => segs.push(target ? { text, target } : { text });
  const sh = v.affect.shock!, partner = sh.partnerId, it = thingName(w, p, sh.referent), pn = nameIn(w, partner);
  const tries = w.episodes.filter(x => x.gameId === e.gameId && (x.actor === p.id || x.listener === p.id) && x.tick <= sh.tick).length;
  const ep = w.episodes.find(x => x.id === sh.episodeId) ?? e, site = w.sites.find(s => s.id === (ep.siteId ?? ep.visitSiteId));
  const form = ep.form?.length ? `"${ep.form.join(' ')}"` : '', back = ep.received?.length ? `"${ep.received.join(' ')}"` : '';
  // What went wrong, said so that it can be acted on: which word, to whom, what came back, what that cost, what I will do instead.
  add('The work with '); add(it, sh.referent); add(site ? ' at ' : ' failed. ', sh.episodeId); if (site) { add(site.name, site.ecologyId); add(' failed. '); }
  if (form && back) add(`I said ${form} to ${pn}, and ${pn} heard ${back}. `, sh.episodeId);
  else add(`${pn} and I did not mean the same thing by it. `, partner);
  if (v.blame === 'external') { add(pick([`That was ${pn}'s doing: `, `The fault was ${pn}'s: `])); add(pick(['their form never matched mine. ', 'I did what I was shown. ']), partner); }
  else if (v.blame === 'split') add(pick([`I had doubts and ${pn} had none, and we went on anyway. `, `I wanted to stop; ${pn} wanted to go on; neither of us gave way. `]), partner);
  else add(pick(['I read the signs wrong myself. ', 'My own hands got it wrong. ']), sh.episodeId);
  add(tries > 1 ? `That was ${tries} tries, ${sh.effort > 0.8 ? 'each one a day of hard work' : 'each one a day'}, with nothing to show for them. ` : 'It cost a day and left nothing to show. ', sh.episodeId);
  add(pick([`I will not bring ${it} to ${pn} again until we have settled the word first. `, `Before ${pn} and I try ${it} again, we will have to agree what the word is. `, `If you take ${it} to ${pn}, settle the word first, as we did not. `]), sh.referent);
  return segs;
}

/** A consolidated lesson about this referent or partner, softened into dry experience. */
export function lessonLine(w: NativeCivilization, p: NativePerson, v: Voice, ids: string[], pick: <T>(xs: readonly T[]) => T): AccountSegment[] {
  const l = [...v.lessons].reverse().find(s => ids.includes(s.referent) || ids.includes(s.partnerId) || ids.includes(s.targetId));
  if (!l) return [];
  const it = plainThing(thingName(w, p, l.referent));
  if (l.type === 'elated') return [{ text: pick(['I still remember when ', 'There was a day ']) }, { text: it, target: l.referent }, { text: pick([' surprised us all by working. ', ' came out better than anyone hoped. ']) }, { text: 'Since then I give it more chances than I should. ', target: l.episodeId }];
  return [{ text: pick(['Others still go after ', 'People keep trying ']) }, { text: it, target: l.referent },
    { text: pick([', though I learned the hard way it does not forgive a careless hand. ', '; I learned what it costs, and I go slower now. ', '. Once was enough for me. ']), target: l.episodeId }];
}

function topicSensitivity(w: NativeCivilization, p: NativePerson, targetId: string): number {
  const personal = personalAccounts(w, p).find(a => a.id === targetId);
  const event = w.episodes.find(e => e.id === targetId && (e.actor === p.id || e.listener === p.id));
  const person = w.people.find(q => q.id === targetId);
  const deed = w.mores?.deeds.find(d => d.id === targetId || `${d.id}:say` === targetId
    || (d.actor === p.id && d.victims.includes(targetId)) || (d.victims.includes(p.id) && d.actor === targetId));
  const estate = w.property?.estates.find(e =>
    targetId === e.id || targetId === `${e.id}:got` || targetId === `${e.id}:passed`
    || ((e.contested ?? []).includes(p.id) && (e.from === targetId || e.heirs.some(h => h.id === targetId))));
  let sensitivity = 0;
  if (personal?.role === 'hurt' || personal?.role === 'put-out') sensitivity += 0.42;
  else if (personal?.id.startsWith('want:') || personal?.id.includes(':got')) sensitivity += 0.22;
  if (deed && (deed.actor === p.id || deed.victims.includes(p.id))) sensitivity += 0.4;
  if (estate && (estate.from === p.id || estate.heirs.some(h => h.id === p.id) || (estate.contested ?? []).includes(p.id))) sensitivity += 0.35;
  if (event && !event.success) sensitivity += 0.2;
  if (event && voiceOf(w, p).affect.shock?.episodeId === event.id) sensitivity += 0.28;
  if (person && (p.grudge?.[person.id] ?? 0) > 0.1) sensitivity += 0.3;
  if (person && (p.parentIds?.includes(person.id) || person.parentIds?.includes(p.id))) sensitivity += 0.12;
  return Math.min(0.8, sensitivity);
}

/** Disposition and recorded player rapport shape access; the target's sensitivity remains independent. */
export function disclosureOf(w: NativeCivilization, p: NativePerson, targetId: string, rapport?: RapportDisposition): DisclosureLevel {
  const guard = Math.min(1, p.persona?.['guard'] ?? 0), withdraw = Math.min(1, p.persona?.['withdraw'] ?? 0);
  const score = 0.45 + 0.35 * (attachOf(p) - 0.5) - 0.4 * resentOf(p) - 0.32 * guard - 0.18 * withdraw
    - 0.15 * (p.timid ?? 0) + 0.35 * (rapport?.openness ?? 0) + 0.3 * (rapport?.topics[targetId] ?? 0)
    - topicSensitivity(w, p, targetId);
  return score < 0.12 ? 'guarded' : score < 0.52 ? 'measured' : 'open';
}

function guardedAside(w: NativeCivilization, p: NativePerson, targetId: string) {
  const event = w.episodes.find(e => e.id === targetId && (e.actor === p.id || e.listener === p.id));
  const account = personalAccounts(w, p).find(a => a.id === targetId);
  const related = ownContacts(w, p).filter(e => e.actor === targetId || e.listener === targetId);
  const known = p.known[targetId];
  if (!event && !account && !related.length && !known) return undefined;
  const person = w.people.find(q => q.id === targetId);
  const text = event ? 'I remember the work you ask about, but I will not go further into it just now.'
    : person ? `I will not speak of ${person.name} just now.`
      : 'I know what you ask about, but I would rather leave it there.';
  const sourceIds = event ? [event.id] : account ? [account.id] : related.length ? [related.at(-1)!.id] : known ? [known.receiptId] : [];
  return linkedSpeech(w, text, sourceIds);
}

function conciseAnswer<T extends { text: string; segments: AccountSegment[] }>(speech: T): T {
  const match = /^[\s\S]*?[.!?](?=\s|$)/.exec(speech.text);
  if (!match || match[0].length === speech.text.length) return speech;
  let remaining = match[0].length;
  const segments = speech.segments.flatMap(segment => {
    if (remaining <= 0) return [];
    const text = segment.text.slice(0, remaining);
    remaining -= text.length;
    return text ? [{ ...segment, text }] : [];
  });
  return { ...speech, text: match[0], segments };
}

/** In-character answer when the listener asks about something named in testimony. */
function nativeAsideOpen(w: NativeCivilization, p: NativePerson, targetId: string, variant = 0, from?: string): { segments: AccountSegment[]; text: string; sourceIds: string[] } {
  const lived = livedInquiry(w, p, targetId, variant);
  if (lived) return lived;
  const r = rng(hash(`${w.descent.seed}:${p.id}:aside:${targetId}:${variant}`));
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)] ?? xs[0]!;
  const v = voiceOf(w, p), stance = pickStance(v, r), segs: AccountSegment[] = [], src: string[] = [];
  const add = (text: string, target?: string) => { segs.push(target ? { text, target } : { text }); if (target) src.push(target); };
  const raw = v.affect.type === 'disappointed' && v.affect.shock && [v.affect.shock.targetId, v.affect.shock.partnerId, v.affect.shock.referent].includes(targetId);
  const mine = w.episodes.filter(e => (e.actor === p.id || e.listener === p.id));
  const other = w.people.find(o => o.id === targetId);
  if (raw) {
    const sh = v.affect.shock!;
    add(pick(["Don't. ", 'Not that again. ', 'Leave it. ']));
    add(other ? `${other.name}? ` : `${thingName(w, p, sh.referent)}? `, targetId);
    add(other ? pick(['I am done working beside them for now. ', 'We will see if they show up next time. ']) : pick(['Leave it where it lies. ', 'I will not waste another day on it. ']), sh.episodeId);
  } else if (other) {
    const shared = mine.filter(e => e.actor === other.id || e.listener === other.id), good = shared.filter(e => e.success).length;
    const kin = other.parentIds?.includes(p.id) ? 'my own child' : p.parentIds?.includes(other.id) ? (other.sex === 'female' ? 'my mother' : other.sex === 'male' ? 'my father' : 'the one I budded from') : p.parentIds?.length && other.parentIds?.some(q => p.parentIds!.includes(q)) ? 'my sibling' : '';
    add(`${other.name}`, other.id); add(kin ? `, ${kin}. ` : '? ');
    if (!shared.length) {
      const heard = p.stories.find(s => s.kind === 'received' && s.fromId === other.id);
      add(heard ? pick(['We never worked together, but they told me things. ', 'Only by what they passed on to me. ']) : pick(['I barely know them. ', 'We have never shared ground. ', 'Only by name, and by what others say. ']), heard?.episodeId);
    } else {
      add(good === shared.length ? 'Our work has held when we shared it. ' : good === 0 ? 'Our work together has come to nothing. ' : 'Some days the work held; other days it did not. ', shared.at(-1)?.id);
      const t: Record<Stance, string[]> = {
        display: good / shared.length > 0.5 ? ['They keep up with me, mostly. ', 'Good enough beside me. '] : ['They slow me down, if I am honest. '],
        protect: kin ? ['I watch over them as best I can. ', 'I worry for them more than I say. '] : ['They mean well. I would not trust them near the young yet. ', 'Steady enough to feed a household. '],
        ally: ['I would stand with them. ', 'They have not let me down when it counted. '],
        police: good / shared.length < 0.5 ? ['I keep an eye on them. ', 'They owe more than they have given. '] : ['Reliable, so far. I keep count anyway. '],
        empiric: ['Their hands are steady; their forms drift. ', 'They read the material differently from me. '] };
      add(pick(t[stance]));
    }
    const posit = (p.posits ?? []).filter(x => x.aboutId === other.id).at(-1);
    if (posit) add({ 'kept-other-way': 'I think they hold to some other way they were taught. ', unattending: 'Half the time their mind is elsewhere. ', 'came-to-trust': 'They have come to trust the work. ', 'knows-the-work': 'They know the work, I will grant that. ', delights: 'They love the doing for its own sake. ' }[posit.state], posit.id);
    if (other.diedAt !== undefined) add(pick(['They are gone now. ', 'Dead, and I still count them among us. ']));
  } else {
    const ep = w.episodes.find(e => e.id === targetId);
    const ref = ep?.referent ?? targetId;
    const on = mine.filter(e => e.referent === ref), good = on.filter(e => e.success).length;
    const reasoned = musing(w, p, ref, from, variant);
    const known = p.known[ref], heard = known?.heard;
    const it = thingName(w, p, ref);
    if (reasoned) { for (const x of reasoned.segments) segs.push(x); for (const l of reasoned.links) src.push(l); }
    else if (!on.length && !known) { add(pick(['That? I have nothing to tell of it. ', 'I have never met it. Ask someone who has. ', 'No. That is beyond what I know. ']), targetId); }
    else {
      add(`${it.charAt(0).toUpperCase()}${it.slice(1)}. `, ref);
      if (!on.length) {
        const s = heard ? p.stories.find(s => s.referent === ref && s.kind === 'received') : undefined;
        if (s) { add('I only have it by telling, from '); add(nameIn(w, s.fromId), s.fromId); add(pick(['. I cannot vouch for it. ', '. I tell it the way it came. '])); }
        else add('I know its form, but have no shared work with it to tell of. ', ref);
      }
      else {
        const first = on[0];
        if (!first) return linkedSpeech(w, segs.map(s => s.text).join('').trim(), src);
        add(pick(['The first time I met it was with ', 'I learned it beside ']));
        const who = first.actor === p.id ? first.listener : first.actor; add(nameIn(w, who), who); add('. ', first.id);
        add(good === on.length ? 'I have kept coming back to it. ' : good === 0 ? 'I have tried it and had nothing for the trouble. ' : 'I have had both good and bad days with it. ', on.at(-1)?.id);
        const t: Record<Stance, string[]> = {
          display: ['Few handle it the way I do. ', 'I have the knack of it now. '],
          protect: good < on.length / 2 ? ['I keep the young away from it. ', 'It is not worth the risk to the household. '] : ['It keeps us fed when it goes right. '],
          ally: ['It is easier with two who trust each other. ', 'Never alone; always with someone. '],
          police: ['People claim to know it who do not. ', 'Watch who says they mastered it. '],
          empiric: good < on.length / 2 ? ['It resists; the form has to suit it, not us. '] : ['It answers to the right form, every time. '] };
        add(pick(t[stance]));
      }
      for (const s of lessonLine(w, p, v, [ref], pick)) segs.push(s);
      const why = (p.etiologies ?? []).find(x => w.practices.find(g => g.id === x.practiceId)?.referent === ref);
      if (why) add(pick(['I have my own idea why it goes that way. ', 'I have a reason for it, my own. ']), why.id);
    }
  }
  const text = segs.map(s => s.text).join('').trim();
  // Retain exact targets while conservatively smoothing assembled speech.
  const cleaned = linkedSpeech(w, text, src, segs.filter((s): s is AccountSegment & { target: string } => !!s.target).map(s => ({ text: s.text.trim(), target: s.target })));
  return cleaned;
}

/** In-character answer; a measured answer stays on its first source-backed sentence. */
export function nativeAside(w: NativeCivilization, p: NativePerson, targetId: string, variant = 0, from?: string, disclosure: DisclosureLevel = 'open'): { segments: AccountSegment[]; text: string; sourceIds: string[] } {
  if (disclosure === 'guarded') {
    const boundary = guardedAside(w, p, targetId);
    if (boundary) return boundary;
  }
  const answer = nativeAsideOpen(w, p, targetId, variant, from);
  return disclosure === 'measured' ? conciseAnswer(answer) : answer;
}
