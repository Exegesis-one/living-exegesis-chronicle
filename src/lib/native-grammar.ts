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

/** Chance a contact between two who share two present things also carries a two-word utterance. */
export const UTTER_CHANCE = 0.2;
/** Chance the speaker's order slips against her habit (the exploration that lets conventions change). */
export const ORDER_SLIP = 0.1;
/** Successful uses of one pair before the speaker wears it into a compound. */
export const COMPOUND_AT = 3;
/** Habit movement: toward an order that worked, a listener's toward one that was misread, and a speaker's after a misreading. */
const WIN = 0.2, LISTENER_YIELD = 0.35, SPEAKER_YIELD = 0.1;

/** `agent` is the thing meant to act, `patient` the thing acted on; `order` records which was said first. */
export interface NativeUtterance {
  id: string; tick: number; actor: string; listener: string; agent: string; patient: string;
  order: 'agent-first' | 'agent-second'; form: string[]; compound: boolean; success: boolean;
  class: string; siteId?: string; contactId: string; parentIds: string[];
}
export interface Compound { form: string[]; uses: number; receiptId: string }

/** The order lean of a person: positive = agent said first. Founders' lean is their own hash; the born take their parents' mean with a small own variation. */
export function orderHabit(p: NativePerson, cls: string): number {
  return p.order?.[cls] ?? (hash(`${p.id}:order:${cls}`) % 2001) / 1000 - 1;
}
/** A relation's class: the kinds of the two things (a tool on ground, a body on an organism...). Each class settles its own order, so one world can say tool-first for one relation and tool-last for another. */
export const classOf = (kinds: Map<string, string>, agent: string, patient: string) => `${kinds.get(agent) ?? 'thing'}>${kinds.get(patient) ?? 'thing'}`;

const keyOf = (agent: string, patient: string) => `${agent}>${patient}`;
/** Wear: where two words meet the speaker drops the closing unit of the first when it has more than one. */
const wear = (first: string[], second: string[]) => [...(first.length > 1 ? first.slice(0, -1) : first), ...second];

export function speak(w: NativeCivilization, actor: NativePerson, listener: NativePerson, e: NativeReceipt, present: string[], kinds: Map<string, string>) {
  const r = rng(hash(`${w.descent.seed}:grammar:${w.ticks}`));
  if (r() >= UTTER_CHANCE) return;
  const shared = present.filter(k => actor.known[k] && listener.known[k]);
  if (shared.length < 2) return;
  const agent = shared[Math.floor(r() * shared.length)]!, rest = shared.filter(k => k !== agent), patient = rest[Math.floor(r() * rest.length)]!;
  const key = keyOf(agent, patient);
  const cls = classOf(kinds, agent, patient), hA = orderHabit(actor, cls), hL = orderHabit(listener, cls);
  const slip = r() < ORDER_SLIP, first = (hA >= 0) !== slip; // true = agent said first
  const mine = actor.compounds?.[key];
  const usedCompound = !!mine && mine.uses >= COMPOUND_AT && !!listener.compounds?.[key];
  const fa = actor.known[agent]!.form, fp = actor.known[patient]!.form;
  const form = usedCompound ? [...mine!.form] : first ? wear(fa, fp) : wear(fp, fa);
  // The listener reads a compound he already holds as itself; a long form he reads by his own order habit.
  const understood = usedCompound ? true : (hL >= 0) === first;
  const order = first ? 'agent-first' as const : 'agent-second' as const, lean = first ? 1 : -1;
  const u: NativeUtterance = { id: `utter:${w.ticks}`, tick: w.ticks, actor: actor.id, listener: listener.id, agent, patient, order, form, compound: usedCompound, success: understood, class: cls,
    ...(e.siteId ? { siteId: e.siteId } : {}), contactId: e.id, parentIds: [e.id, agent, patient, actor.known[agent]!.receiptId, actor.known[patient]!.receiptId] };
  (w.utterances ??= []).push(u);
  if (usedCompound) { mine!.uses++; const theirs = listener.compounds![key]!; theirs.uses++; return; }
  if (understood) {
    (actor.order ??= {})[cls] = hA + WIN * (lean - hA); (listener.order ??= {})[cls] = hL + WIN * (lean - hL);
    for (const p of [actor, listener]) { const c = ((p.compounds ??= {})[key] ??= { form: [], uses: 0, receiptId: u.id }); c.uses++; }
    const own = actor.compounds![key]!;
    if (own.uses >= COMPOUND_AT && own.form.length === 0) {
      own.form = [...form]; own.receiptId = u.id;
      // The listener has heard the long form often enough to be given the worn one at the next meeting; his own entry is filled then.
      const l = listener.compounds![key]!; if (l.uses >= 1 && l.form.length === 0) l.form = [...form];
      w.records.push({ id: `compound:${key}:${actor.id}`, parents: [agent, patient, u.id], step: w.ticks, domain: 'usage', process: 'a repeated pair worn into one compound',
        parts: ['template', 'tether'], values: { length: form.length, uses: own.uses }, reason: 'A pair that keeps being understood loses the join between its words; only those who already understood the long form can follow the short one.' });
    }
  } else {
    (listener.order ??= {})[cls] = hL + LISTENER_YIELD * (lean - hL); (actor.order ??= {})[cls] = hA + SPEAKER_YIELD * ((hL >= 0 ? 1 : -1) - hA);
  }
}

/** A child's lean in each class: the mean of its parents' with a small own variation (called when someone is born). */
export function inheritOrder(parents: NativePerson[], id: string): Record<string, number> {
  const classes = new Set(parents.flatMap(p => Object.keys(p.order ?? {}))), out: Record<string, number> = {};
  for (const c of classes) {
    const own = (hash(`${id}:order:${c}`) % 2001) / 1000 - 1, mean = parents.reduce((a, p) => a + orderHabit(p, c), 0) / parents.length;
    out[c] = Math.max(-1, Math.min(1, 0.85 * mean + 0.15 * own));
  }
  return out;
}

export interface ClassReport { class: string; utterances: number; agree: number; lean: 'agent-first' | 'agent-second'; late: number }
export interface GrammarReport { utterances: number; lateSuccess: number; earlySuccess: number; classes: ClassReport[]; settledClasses: number; compounds: number; compoundUses: number; settled: boolean }
/** Whether conventions exist: late utterances mostly succeed, at least three relation classes have most living people leaning one way, and some pairs have been worn into compounds. */
export function grammarReport(w: NativeCivilization): GrammarReport {
  const us = w.utterances ?? [], alive = w.people.filter(p => p.diedAt === undefined);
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
  return { utterances: us.length, earlySuccess: early, lateSuccess: late, classes, settledClasses, compounds: compounds.size, compoundUses: uses, settled: us.length >= 100 && settledClasses >= 3 && late >= 0.6 && compounds.size >= 3 };
}
