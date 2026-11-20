// What the settlement as a whole tells, as one grown speaker carries it: the lore a place has come to share once its record has
// climbed the ladder of story forms (native-ladder.ts) and leans to one of the totalizing forms (native-forms.ts). Every line is
// read off an exact record (a deed that crossed settlements, an exile, a custom met again and again, a debt still owed, a fear many
// hold at this place); nothing is invented, and a place whose record has not climbed that far has no such lore to tell.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { ladderOf } from './native-ladder';
import { formsOf, type Form } from './native-forms';
import { juvenile } from './native-grammar';

export const LORE = { MIN_LEVEL: 6 };
const PAST: Record<string, string> = { befoul: 'fouled the water', poison: 'poisoned what others ate', infect: 'brought sickness', take: 'took what was not theirs', steal: 'stole a store', injure: 'hurt someone', accuse: 'accused someone falsely' };
const WAY: Record<string, string> = { befoul: 'fouls the water', poison: 'poisons what others eat', infect: 'brings sickness among us', take: 'takes what is not theirs', steal: 'steals from a store', injure: 'hurts another', accuse: 'accuses falsely' };
const times = (n: number) => n === 2 ? 'twice' : `${n} times`;
const memo = new WeakMap<object, { ladder: ReturnType<typeof ladderOf>; forms: ReturnType<typeof formsOf> }>();
const readOf = (w: NativeCivilization) => { const k = w.people; let r = memo.get(k); if (!r || (r as { t?: number }).t !== w.ticks) { r = { ladder: ladderOf(w), forms: formsOf(w) }; (r as { t?: number }).t = w.ticks; memo.set(k, r); } return r; };

export interface Lore { text: string; ids: string[]; form: Form | 'custom'; level: number }
/** The highest story form this speaker's settlement has reached, and the shared tale that goes with it, or nothing. */
export function communalLore(w: NativeCivilization, p: NativePerson, skip: Form[] = []): Lore | undefined {
  if (juvenile(p, w.ticks) || p.diedAt !== undefined) return undefined;
  const { ladder, forms } = readOf(w), rung = ladder.sites.find(r => r.siteId === p.siteId), level = Math.max(0, ...(rung?.crossed ?? []), ...ladder.world);
  if (level < LORE.MIN_LEVEL) return undefined;
  const lean = forms.sites.find(l => l.siteId === p.siteId), name = (id?: string) => w.people.find(q => q.id === id)?.name, site = (id?: string) => w.sites.find(s => s.id === id)?.name ?? 'that place';
  const deeds = w.mores?.deeds ?? [], here = site(p.siteId);
  const order: Form[] = lean ? (Object.keys(lean.weights) as Form[]).sort((a, b) => lean.weights[b] - lean.weights[a]) : [];
  for (const f of order.filter(f => !skip.includes(f))) {
    if (f === 'heroic') {
      const d = [...deeds].reverse().find(d => d.found && (d.response === 'expel' && d.siteId === p.siteId || (() => { const v = w.people.find(q => q.id === d.victims[0]); return v && v.siteId !== d.siteId && (d.siteId === p.siteId || v.siteId === p.siteId); })()));
      const actor = name(d?.actor), victim = w.people.find(q => q.id === d?.victims[0]);
      if (d && actor) return { form: f, level, ids: [d.id], text: d.response === 'expel'
        ? `Everyone at ${here} is told how ${actor} ${PAST[d.kind] ?? 'did wrong'} and was put out for it. It is told whenever someone forgets what we do.`
        : `They still tell how ${actor} of ${site(d.siteId)} ${PAST[d.kind] ?? 'did wrong'}${victim ? ` to ${victim.name} of ${site(victim.siteId)}` : ''}. Since then the two places have not been easy with each other.` };
    }
    if (f === 'precedent' || f === 'expiation') {
      const debt = (w.mores?.debts ?? []).find(x => x.paid < x.owed && (x.debtor === p.id || x.creditor === p.id));
      if (f === 'expiation' && debt && name(debt.debtor) && name(debt.creditor)) return { form: f, level, ids: [debt.deedId], text: debt.debtor === p.id ? `What I did to ${name(debt.creditor)} is not yet made right. Here a thing owed is not forgotten; it is carried until it is paid.` : `${name(debt.debtor)} still owes me for what was done. Here we say a debt outlives the day, and the one who owes it knows.` };
      const heir = [...w.people].reverse().find(q => q.diedAt !== undefined && q.siteId === p.siteId && q.heired);
      if (f === 'precedent' && heir) return { form: f, level, ids: [heir.id], text: `When ${heir.name} died, what was held passed on as it always has at ${here}. We tell each death by who it went to, and by who was passed over.` };
    }
    if (f === 'itinerary') {
      const fx = (w.fixations ?? []).filter(x => x.kind === 'fear' && x.siteId === p.siteId && x.holders[p.id] !== undefined).sort((a, b) => Object.keys(b.holders).length - Object.keys(a.holders).length)[0];
      if (fx && Object.keys(fx.holders).length >= 2) return { form: f, level, ids: [fx.id], text: `Every child at ${here} is walked past the place of the fear and told what happened there. ${Object.keys(fx.holders).length} of us still carry it.` };
    }
  }
  const norm = (w.mores?.norms ?? []).filter(n => n.siteId === p.siteId && n.times >= 3).sort((a, b) => b.times - a.times)[0];
  if (norm) { const first = name(norm.by); return { form: 'custom', level, ids: [norm.id], text: `At ${here}, when someone ${WAY[norm.kind] ?? 'does wrong'}, it is met the same way; it has been met ${times(norm.times)}${first ? ` since ${first} first stood against it` : ''}. That is how we tell what is ours.` }; }
  return undefined;
}
