// Two-word utterances and the order conventions that grow from them. Nothing here is assigned: a speaker
// puts two things she and her listener both know and both can see into a sequence, the listener reads the
// sequence with the order habit he has, and whether the two agree decides what each keeps. The habit starts
// as a personal lean drawn from the person's own hash (an idiosyncrasy, like a gene), and the local
// convention is whatever the successes and repairs of those meetings leave. A pair that keeps succeeding is
// worn into one shorter compound, and the compound spreads only to those who already understood the long form.
// Learning rates are bounded engine hypotheses, after the convention games of Steels (1995) and Kirby's
// iterated-learning work; they are not calibrated anthropology. Draws come from their own hash stream, so
// adding this changes nothing in the contact history it listens to.
import { hash, rng } from './library';
import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import { lensOf } from './native-inner';
import { tellGrievance, slight } from './native-grievance';
import { touch, SAL_FIRST } from './native-memory';
import { LEARNING_PERIOD } from './native-power';
import { occasion, FIRM } from './native-expect';
import { note } from './native-log';

/** Chance a contact between two who share two present things also carries a two-word utterance. */
export const UTTER_CHANCE = 0.2;
/** Chance the speaker's order slips against her habit (the exploration that lets conventions change). */
export const ORDER_SLIP = 0.1;
/** Successful uses of one pair before the speaker wears it into a compound. */
export const COMPOUND_AT = 3;
/** Habit movement: toward an order that worked, a listener's toward one that was misread, and a speaker's after a misreading. */
const WIN = 0.2, LISTENER_YIELD = 0.35, SPEAKER_YIELD = 0.1;
/** Chance a unit is mis-produced, scaled by (1 - dexterity); the listener recovers it with chance acuity. */
export const UNIT_SLIP = 0.12;
/** A compound is recalled with chance retention + this slack; a failed recall costs the listener a use. */
export const RECALL_SLACK = 0.35;
/** A child learns faster than an adult (rate multiplier), sharpens what it hears toward a firm habit, and overhears adults at its site. */
export const CHILD_RATE = 3, CHILD_SHARPEN = 1.25, OVERHEAR = 0.5;
/** Chance a speaker with a posit that the listener keeps things another way speaks in the listener's order, scaled by openness. */
export const ACCOMMODATE = 0.8;
/** Chance an utterance is about something not here: the speaker names a thing the listener has not met beside one they both see. */
export const DISPLACE = 0.35;
/** Understood uses of a kind in the patient place before the speaker coins a marker for it. */
export const MARKER_AT = 12;
/** Stakes (engine posit): an utterance that has a tool in it is a work instruction. Understood, both work better and gain STAKE_GAIN × the tool's yield in store; misread, the listener's effort is wasted and they come away hurt by STAKE_HURT × yield. Small enough to move a lineage over generations, not a single life. */
export const STAKE_GAIN = 0.08, STAKE_HURT = 0.12;
/** Compression by use (engine posits, after Zipf's law of abbreviation and Shannon-style coding): a word both speaker and hearer have used ABBREV_AT times per unit above two is worn one unit shorter, unless that would make it sound like another word either knows. */
export const ABBREV_AT = 4, ABBREV_CHANCE = 0.3;
/** Context-dependent compression: a pair that has settled on a patient (pair history counts double, plus what others at the site have settled on, ELIDE_AFTER in all) leave it unsaid, with chance scaled by the hearer's memory. */
export const ELIDE_AFTER = 4, ELIDE_CHANCE = 0.4, ELIDE_WINDOW = 150;

/** `agent` is the thing meant to act, `patient` the thing acted on; `order` records which was said first. */
export interface NativeUtterance {
  id: string; tick: number; actor: string; listener: string; agent: string; patient: string;
  order: 'agent-first' | 'agent-second'; form: string[]; compound: boolean; success: boolean;
  class: string; siteId?: string; contactId: string; parentIds: string[];
  /** The agent was not present (named by the speaker for a listener who had not met it); the pair was marked; the speaker was a visitor; a unit was mis-produced. */
  displaced?: boolean; marked?: boolean; visit?: boolean; slipped?: boolean;
  /** The patient was left unsaid because the pair had settled on it (context-dependent compression). */
  elided?: boolean;
  /** "X is not here": said of something both expected and cannot find. Agent and patient are the one thing. */
  neg?: true; about?: string;
  /** The speaking and hearing rate multipliers the speaker and listener had (their openness), kept so the order learning can be replayed. */
  sp?: number; hr?: number;
  /** Store gained by each (understood) or health lost by the listener (misread), when a tool was in the utterance. */
  stake?: number;
}
export interface Compound { form: string[]; uses: number; receiptId: string }
/** A marker the speaker puts after a kind of thing in the patient place; a pair that both hold it is read without order. `uses` counts understood utterances that could have carried it. */
export interface Marker { unit: string; uses: number }

/** The order lean of a person: positive = agent said first. Founders' lean is their own hash; the born take their parents' mean with a small own variation. */
export function orderHabit(p: NativePerson, cls: string): number {
  return p.order?.[cls] ?? (hash(`${p.id}:order:${cls}`) % 2001) / 1000 - 1;
}
/** A relation's class: the kinds of the two things (a tool on ground, a body on an organism...). Each class settles its own order, so one world can say tool-first for one relation and tool-last for another. */
export const classOf = (kinds: Map<string, string>, agent: string, patient: string) => `${kinds.get(agent) ?? 'thing'}>${kinds.get(patient) ?? 'thing'}`;

/** Chunking follows co-occurrence, not order: two words said together count as one pair whichever came first. */
export const keyOf = (agent: string, patient: string) => agent < patient ? `${agent}>${patient}` : `${patient}>${agent}`;
/** Wear: where two words meet the speaker drops the closing unit of the first when it has more than one. */
const wear = (first: string[], second: string[]) => [...(first.length > 1 ? first.slice(0, -1) : first), ...second];

export const juvenile = (p: NativePerson, now: number) => p.bornAt !== undefined && now - p.bornAt < LEARNING_PERIOD;
const clampH = (x: number) => Math.max(-1, Math.min(1, x));
/** Move a person's lean in a class toward one order. A child moves faster and sharpens toward a firm habit (regularisation from a small sample). */
export function learnOrder(p: NativePerson, cls: string, lean: number, rate: number, now: number) {
  const h = orderHabit(p, cls), child = juvenile(p, now);
  const next = h + (child ? Math.min(1, rate * CHILD_RATE) : rate) * (lean - h);
  (p.order ??= {})[cls] = clampH(child ? next * CHILD_SHARPEN : next);
}

/** Saying that something is not there (the first operator): when two who both expect an organism find it gone, a speaker names it, and the hearer reads absence from what they both see. Understood uses build up; past NEG_AT the speaker coins a short unit for "not", which the hearer takes up. Nothing here assigns it: it needs something that was there and is not. */
/** Record an utterance and the place it took in the order of inputs. */
const put = (w: NativeCivilization, u: NativeUtterance) => { (w.utterances ??= []).push(u); note(w, 'u', u.id); };
export const NEG_CHANCE = 0.3, NEG_AT = 6, GOT_FOOD = 0.35, FAIL_WINDOW = 20;
/** What a person went out for, and whether it came back: each partner living with her expects it of her, and learns from each day. */
export function noteProvision(w: NativeCivilization, p: NativePerson, food: number) {
  const got = food >= GOT_FOOD;
  for (const x of w.bonds ?? []) { if (x.endedAt || (x.a !== p.id && x.b !== p.id)) continue; const q = w.people.find(c => c.id === (x.a === p.id ? x.b : x.a)); if (q && q.diedAt === undefined && q.siteId === p.siteId) occasion(w, q, `by:${p.id}`, 'food', got, { about: p.id }); }
}
/** Saying "not" about one thing: names it, with the shared unit if there is one, reads from context if not, and builds toward coining the unit. `angry` marks a complaint about someone who did not bring what was expected. */
function sayNot(w: NativeCivilization, speaker: NativePerson, hearer: NativePerson, k: string, e: NativeReceipt, kinds: Map<string, string>, r: () => number, about?: string) {
  const fk = speaker.known[k]!.form, nu = speaker.neg?.unit ?? '', lL = lensOf(w, hearer), cls = classOf(kinds, k, k);
  const understood = nu && hearer.neg?.unit ? r() < lL.retention + RECALL_SLACK : r() < 0.4 + 0.4 * lL.credulity; // without a shared unit it is read from what they both see
  put(w, { id: `utter:${w.ticks}`, tick: w.ticks, actor: speaker.id, listener: hearer.id, agent: k, patient: k, order: 'agent-first', form: nu ? [...fk, nu] : [...fk], compound: false, success: understood, class: cls, neg: true, ...(about ? { about } : {}),
    ...(e.siteId ? { siteId: e.siteId } : {}), contactId: e.id, parentIds: [e.id, k, speaker.known[k]!.receiptId] });
  if (about) slight(w, speaker, about, 0.05, k); // she is angry with the one who came back with nothing
  if (!understood) return;
  const na = (speaker.neg ??= { unit: '', uses: 0 }), nl = (hearer.neg ??= { unit: '', uses: 0 }); na.uses++; nl.uses++;
  if (nu && !nl.unit) nl.unit = nu;
  if (!na.unit && na.uses >= NEG_AT) { na.unit = fk[fk.length - 1] ?? ''; if (na.unit) { nl.unit ||= na.unit;
    w.records.push({ id: `neg:${speaker.id}:${w.ticks}`, parents: [k, e.id], step: w.ticks, domain: 'usage', process: 'a short unit coined for "not here"',
      parts: ['template', 'tether'], values: { uses: na.uses }, reason: 'Two who expected something kept finding it gone and saying so; a speaker who had been understood that way often enough gave "gone" a unit of its own.' }); } }
}
export function speak(w: NativeCivilization, actor: NativePerson, listener: NativePerson, e: NativeReceipt, present: string[], kinds: Map<string, string>, gone: string[] = [], fare: string[] = []) {
  const r = rng(hash(`${w.descent.seed}:grammar:${w.ticks}`));
  // Each of them goes into the place expecting what has been there before; a thing is met or it is not.
  for (const p of [actor, listener]) for (const k of [...present, ...gone]) if (kinds.get(k) === 'organism' && p.known[k]) occasion(w, p, `at:${e.siteId ?? p.siteId}`, `see:${k}`, !gone.includes(k), { ref: k });
  if (r() >= UTTER_CHANCE) return;
  // Someone whose firm expectation of another has just been broken says so, angrily (a partner whose food did not come; a child not fed).
  for (const [from, to] of [[actor, listener], [listener, actor]] as const) {
    const br = from.broke; if (!br || br.about !== to.id || br.outcome !== 'food' && br.outcome !== 'fed' || w.ticks - br.tick > FAIL_WINDOW || !fare.length) continue;
    const kk = fare.filter(k => from.known[k] && to.known[k]); if (!kk.length) continue;
    from.broke = undefined; note(w, 'k', from.id); sayNot(w, from, to, kk[Math.floor(r() * kk.length)]!, e, kinds, r, to.id); return;
  }
  // Or a place where something firmly expected is not there.
  for (const [from, to] of [[actor, listener], [listener, actor]] as const) {
    const br = from.broke; if (!br || !br.ref || br.about || !gone.includes(br.ref) || w.ticks - br.tick > FAIL_WINDOW || !to.known[br.ref] || (to.expect?.[`${br.cue}>${br.outcome}`]?.s ?? 0) < FIRM || r() >= NEG_CHANCE) continue;
    from.broke = undefined; note(w, 'k', from.id); sayNot(w, from, to, br.ref, e, kinds, r); return;
  }
  const shared = present.filter(k => actor.known[k] && listener.known[k]);
  const absent = Object.keys(actor.known).filter(k => !listener.known[k] && !present.includes(k));
  const displaced = shared.length >= 1 && absent.length > 0 && r() < DISPLACE;
  if (shared.length < (displaced ? 1 : 2)) return;
  const lA = lensOf(w, actor), lL = lensOf(w, listener);
  const patient = displaced ? shared[Math.floor(r() * shared.length)]! : '', pick = displaced ? absent : shared;
  const agent = pick[Math.floor(r() * pick.length)]!;
  const pat = displaced ? patient : shared.filter(k => k !== agent)[Math.floor(r() * (shared.length - 1))]!;
  const key = keyOf(agent, pat), cls = classOf(kinds, agent, pat), pk = kinds.get(pat) ?? 'thing';
  // Settled topic: say only the new word and let the hearer supply the patient from what they both carry.
  if (!displaced) {
    const us = w.utterances ?? []; let prior = 0;
    for (let i = us.length - 1, seen = 0; i >= 0 && seen < ELIDE_WINDOW; i--, seen++) { const o = us[i]!; if (o.patient !== pat || !o.success || o.elided || o.neg) continue; if ((o.actor === actor.id && o.listener === listener.id) || (o.actor === listener.id && o.listener === actor.id)) prior += 2; else if (o.siteId === e.siteId) prior++; }
    if (prior >= ELIDE_AFTER && r() < ELIDE_CHANCE) {
      const ok = r() < lL.retention + RECALL_SLACK, af = actor.known[agent]!.form;
      put(w, { id: `utter:${w.ticks}`, tick: w.ticks, actor: actor.id, listener: listener.id, agent, patient: pat, order: 'agent-first', form: [...af], compound: false, success: ok, class: cls, elided: true,
        ...(e.siteId ? { siteId: e.siteId } : {}), contactId: e.id, parentIds: [e.id, agent, pat, actor.known[agent]!.receiptId, actor.known[pat]!.receiptId] });
      return;
    }
  }
  const hA = orderHabit(actor, cls), hL = orderHabit(listener, cls);
  // Audience design: a speaker who has come to believe this listener keeps things another way says it in the listener's order.
  const knowsOther = (actor.posits ?? []).some(x => x.aboutId === listener.id && x.state === 'kept-other-way');
  const accommodate = knowsOther && r() < ACCOMMODATE * lA.openness;
  const visit = !!e.visitSiteId && e.actor === actor.id;
  const slipOrder = r() < ORDER_SLIP, first = accommodate ? hL >= 0 : (hA >= 0) !== slipOrder; // true = agent said first
  const mine = actor.compounds?.[key];
  const usedCompound = !!mine && mine.uses >= COMPOUND_AT && !!listener.compounds?.[key] && mine.form.length > 0;
  const fa = actor.known[agent]!.form, fp = actor.known[pat]!.form;
  let form = usedCompound ? [...mine!.form] : first ? wear(fa, fp) : wear(fp, fa), slipped = false;
  // A hand that is not steady mis-produces a unit (it drops, which shortens the form); the listener recovers it only with acuity.
  if (!usedCompound && form.length > 2 && r() < UNIT_SLIP * (1 - lA.dexterity)) { form = form.filter((_, i) => i !== Math.floor(r() * form.length)); slipped = true; }
  // A marker both hold for the patient's kind: appended after the patient word, and the pair is read without order.
  const mkA = actor.markers?.[pk], mkL = listener.markers?.[pk];
  const marked = !displaced && !usedCompound && !!mkA && mkA.uses >= MARKER_AT && !!mkL;
  if (marked) form = [...form, mkA!.unit];
  const recovered = !slipped || r() < lL.acuity;
  const recalled = !usedCompound || r() < lL.retention + RECALL_SLACK;
  const understood = recovered && recalled && (usedCompound || marked ? true : (hL >= 0) === first);
  const order = first ? 'agent-first' as const : 'agent-second' as const, lean = first ? 1 : -1;
  const u: NativeUtterance = { id: `utter:${w.ticks}`, tick: w.ticks, actor: actor.id, listener: listener.id, agent, patient: pat, order, form, compound: usedCompound, success: understood, class: cls,
    ...(e.siteId ? { siteId: e.siteId } : {}), contactId: e.id, parentIds: [e.id, agent, pat, actor.known[agent]!.receiptId, actor.known[pat]!.receiptId],
    ...(displaced ? { displaced } : {}), ...(marked ? { marked } : {}), ...(visit ? { visit } : {}), ...(slipped ? { slipped } : {}) };
  const tool = kinds.get(agent) === 'tool' ? agent : kinds.get(pat) === 'tool' ? pat : undefined;
  if (tool && !displaced) {
    const y = w.descent.tools.find(t => t.id === tool)?.values['yield'] ?? 0.3;
    if (understood) { const g = STAKE_GAIN * y; actor.store = (actor.store ?? 0) + g; listener.store = (listener.store ?? 0) + g; u.stake = Math.round(g * 1000) / 1000; }
    else { const h = STAKE_HURT * y; listener.health = Math.max(0, (listener.health ?? 1) - h); u.stake = -Math.round(h * 1000) / 1000; }
  }
  const speed = 0.5 + lA.openness, hear = 0.5 + lL.openness; u.sp = speed; u.hr = hear;
  put(w, u);
  // A visitor takes on the host's order; the host barely moves (the guest accommodates).
  if (visit) { learnOrder(actor, cls, hL >= 0 ? 1 : -1, 0.15 * speed, w.ticks); note(w, 'v', actor.id, cls, hL >= 0 ? 1 : -1, 0.15 * speed); }
  // Overhearing: children at the site pick the order up from adults talking, without being addressed.
  for (const c of w.people) if (c.diedAt === undefined && c.siteId === actor.siteId && c.id !== actor.id && c.id !== listener.id && juvenile(c, w.ticks) && r() < OVERHEAR) { learnOrder(c, cls, lean, WIN, w.ticks); const cu = understood && !marked && !displaced; note(w, 'o', c.id, cls, lean, cu ? key : ''); if (cu) { const cc = ((c.compounds ??= {})[key] ??= { form: [], uses: 0, receiptId: u.id }); cc.uses++; } }
  if (usedCompound) { if (!recalled) { const t = listener.compounds![key]!; t.uses = Math.max(0, t.uses - 1); return; } mine!.uses++; listener.compounds![key]!.uses++; return; }
  if (displaced) {
    // Context teaches: the listener knows the patient and read the order, so the unfamiliar word is taken to be the other thing named.
    if (understood && r() < 0.5 + 0.5 * lL.credulity) { listener.known[agent] = { form: [...fa], receiptId: e.id, heard: true }; touch(w, listener, agent, SAL_FIRST); }
    return;
  }
  if (marked) { mkA!.uses++; mkL!.uses++; }
  if (understood) {
    tellGrievance(w, actor, listener, u.id, r);
    if (!marked) { learnOrder(actor, cls, lean, WIN * speed, w.ticks); learnOrder(listener, cls, lean, WIN * hear, w.ticks); }
    const mk = (p: NativePerson) => { const m = ((p.markers ??= {})[pk] ??= { unit: '', uses: 0 }); if (!marked) m.uses++; return m; };
    const ma = mk(actor), ml = (listener.markers?.[pk] ? mk(listener) : undefined);
    // A kind that keeps turning up in the patient place is given a short marker, the closing unit of the word just used for it; the hearer takes it up on first hearing.
    if (ma.uses >= MARKER_AT && !ma.unit) { ma.unit = fp[fp.length - 1] ?? ''; if (ma.unit) { (listener.markers ??= {})[pk] ??= { unit: ma.unit, uses: 1 };
      w.records.push({ id: `marker:${pk}:${actor.id}`, parents: [pat, u.id], step: w.ticks, domain: 'usage', process: 'a kind in the patient place given a short marker',
        parts: ['template', 'tether'], values: { uses: ma.uses }, reason: 'A kind that keeps turning up as the thing acted on is marked by a short unit, so a pair that carries it no longer needs its order to be read.' }); } }
    void ml;
    for (const p of [actor, listener]) { const c = ((p.compounds ??= {})[key] ??= { form: [], uses: 0, receiptId: u.id }); c.uses++; }
    const own = actor.compounds![key]!;
    if (own.uses >= COMPOUND_AT && own.form.length === 0) {
      own.form = [...form]; own.receiptId = u.id;
      // The listener has heard the long form often enough to be given the worn one at the next meeting; his own entry is filled then.
      const l = listener.compounds![key]!; if (l.uses >= 1 && l.form.length === 0) l.form = [...form];
      w.records.push({ id: `compound:${key}:${actor.id}`, parents: [agent, pat, u.id], step: w.ticks, domain: 'usage', process: 'a repeated pair worn into one compound',
        parts: ['template', 'tether'], values: { length: form.length, uses: own.uses }, reason: 'A pair that keeps being understood loses the join between its words; only those who already understood the long form can follow the short one.' });
    }
  } else {
    learnOrder(listener, cls, lean, LISTENER_YIELD * hear, w.ticks); learnOrder(actor, cls, hL >= 0 ? 1 : -1, SPEAKER_YIELD * speed, w.ticks);
  }
}

/** A child's lean in each class: the mean of its parents' with a small own variation (called when someone is born). */
export function inheritOrder(parents: NativePerson[], id: string): Record<string, number> {
  const classes = new Set(parents.flatMap(p => Object.keys(p.order ?? {}))), out: Record<string, number> = {};
  for (const c of classes) {
    const own = (hash(`${id}:order:${c}`) % 2001) / 1000 - 1, mean = parents.reduce((a, p) => a + orderHabit(p, c), 0) / parents.length;
    out[c] = Math.max(-1, Math.min(1, 0.5 * mean + 0.5 * own)); // only half is carried over; the rest is learned from what the child hears
  }
  return out;
}

export interface ClassReport { class: string; utterances: number; agree: number; lean: 'agent-first' | 'agent-second'; late: number }
export interface GrammarReport { utterances: number; lateSuccess: number; earlySuccess: number; classes: ClassReport[]; settledClasses: number; compounds: number; compoundUses: number; settled: boolean;
  /** Utterances about things not present and how many taught a word; kinds with a marker among the living; marked and slipped and visitor utterances; classes where villages lean differently and the share of them that agree overall. */
  negations: number; negUnits: number; displaced: number; markerKinds: number; marked: number; slipped: number; visits: number; divergentClasses: number }
/** Whether conventions exist: late utterances mostly succeed, at least three relation classes have most living people leaning one way, and some pairs have been worn into compounds. */
export function grammarReport(w: NativeCivilization): GrammarReport {
  const us = (w.utterances ?? []).filter(u => !u.neg), alive = w.people.filter(p => p.diedAt === undefined);
  const rate = (xs: NativeUtterance[]) => xs.length ? xs.filter(u => u.success).length / xs.length : 0;
  const count = new Map<string, number>(); for (const u of us) count.set(u.class, (count.get(u.class) ?? 0) + 1);
  const classes: ClassReport[] = [];
  for (const [cls, n] of count) {
    if (n < 20 || !alive.length) continue;
    const leans = alive.map(p => orderHabit(p, cls) >= 0 ? 1 : -1), net = leans.reduce<number>((a, b) => a + b, 0), d = net >= 0 ? 1 : -1;
    const cu = us.filter(u => u.class === cls), tail = cu.slice(-Math.max(5, Math.floor(cu.length / 4)));
    classes.push({ class: cls, utterances: n, agree: leans.filter(l => l === d).length / leans.length, lean: d > 0 ? 'agent-first' : 'agent-second', late: rate(tail) });
  }
  classes.sort((a, b) => b.utterances - a.utterances);
  const compounds = new Set<string>(); let uses = 0;
  for (const p of alive) for (const [k, c] of Object.entries(p.compounds ?? {})) if (c.form.length) { compounds.add(k); uses += c.uses; }
  const n = Math.max(1, Math.floor(us.length / 4)), early = rate(us.slice(0, n)), late = rate(us.slice(-n));
  const settledClasses = classes.filter(c => c.agree >= 0.75 && c.late >= 0.6).length;
  const mk = new Set<string>(); for (const p of alive) for (const [k, m] of Object.entries(p.markers ?? {})) if (m.unit && m.uses >= MARKER_AT) mk.add(k);
  let divergent = 0; for (const c of classes) { const tops = new Map<string, number>(); for (const p of alive) tops.set(p.siteId, (tops.get(p.siteId) ?? 0) + (orderHabit(p, c.class) >= 0 ? 1 : -1)); const signs = new Set([...tops.values()].filter(v => v !== 0).map(v => Math.sign(v))); if (signs.size > 1) divergent++; }
  return { utterances: us.length, negations: (w.utterances ?? []).filter(u => u.neg).length, negUnits: new Set(alive.filter(p => p.neg?.unit).map(p => p.neg!.unit)).size, displaced: us.filter(x => x.displaced).length, markerKinds: mk.size, marked: us.filter(x => x.marked).length, slipped: us.filter(x => x.slipped).length, visits: us.filter(x => x.visit).length, divergentClasses: divergent, earlySuccess: early, lateSuccess: late, classes, settledClasses, compounds: compounds.size, compoundUses: uses, settled: us.length >= 100 && settledClasses >= 3 && late >= 0.6 && compounds.size >= 3 };
}

/** A successful contact about a word both know: count the use, and once it is common enough, wear it one unit shorter in both mouths. */
export function wearByUse(w: NativeCivilization, a: NativePerson, b: NativePerson, referent: string, r: () => number) {
  const ka = a.known[referent], kb = b.known[referent]; if (!ka || !kb) return;
  a.known[referent] = { ...ka, uses: (ka.uses ?? 0) + 1 }; b.known[referent] = { ...kb, uses: (kb.uses ?? 0) + 1 };
  const x = a.known[referent]!, y = b.known[referent]!;
  if (x.form.length <= 2 || x.form.join(' ') !== y.form.join(' ')) return;
  if (Math.min(x.uses!, y.uses!) < ABBREV_AT * (x.form.length - 2) || r() >= ABBREV_CHANCE) return;
  const shorter = x.form.filter((_, i) => i !== 1), key = shorter.join(' ');
  for (const p of [a, b]) for (const [ref, k] of Object.entries(p.known)) if (ref !== referent && k.form.join(' ') === key) return;
  a.known[referent] = { ...x, form: [...shorter] }; b.known[referent] = { ...y, form: [...shorter] };
  w.records.push({ id: `worn:${referent}:${a.id}:${w.ticks}`, parents: [referent, x.receiptId], step: w.ticks, domain: 'usage', process: 'a word worn shorter by use',
    parts: ['template'], values: { before: x.form.length, after: shorter.length, uses: Math.min(x.uses!, y.uses!) }, reason: 'A word said often between two who understand it loses a unit, so what is said most is cheapest to say.' });
}
