// Saying what a thing is to someone who does not know it, from the constellation she holds of it (native-constellation.ts): what it goes
// with, where, with whom, and how it sits with her. A person she can place comes with what she knows of them (the knot map, or who told her).
import type { NativeCivilization, NativePerson } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { referentName } from './native-musing';
import { symbolOf, nameOf as symName, AXES, POLES } from './native-concepts';
import { constellationOf, type Constellation } from './native-constellation';
import { DO } from './native-deed-testimony';

const cap = (t: string) => t.replace(/^\S/, c => c.toUpperCase());
const list = (xs: string[]) => xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '';
const refNameOf = (w: NativeCivilization, p: NativePerson, ref: string) => ref.startsWith('life:') ? referentName(w, p, ref, false, () => 0.5) : ref;
const EVENT_WORD: Record<string, string> = { told: 'what I was told', fed: 'being fed', witness: 'what I have seen happen', recall: 'remembering', warn: 'warnings', grievance: 'old wrongs', wound: 'being hurt', craft: 'making', bond: 'bonding', birth: 'births', brood: 'bringing up young', imprint: 'what stayed with me', anticipate: 'waiting for something' };
const alive = (w: NativeCivilization, q: NativePerson) => q.diedAt === undefined || q.diedAt > w.ticks;
/** What she knows of a person, short: from the knot map, and failing that from who told her of them. Everyone she has a name for has at least this. */
export function knownAs(w: NativeCivilization, p: NativePerson, o: NativePerson): string {
  if (p.parentIds?.includes(o.id)) return 'who raised me';
  if (o.parentIds?.includes(p.id)) return 'my child';
  if ((p.parentIds ?? []).some(x => o.parentIds?.includes(x))) return 'who shares my parent';
  const bond = (w.bonds ?? []).find(b => (b.a === p.id && b.b === o.id) || (b.b === p.id && b.a === o.id));
  if (bond) return bond.endedAt !== undefined ? 'once my mate' : 'my mate';
  if (p.home && p.home === o.home) return 'who sleeps under my roof';
  const told = p.stories.find(st => st.kind === 'received' && (st.referent === `name:${o.id}` || st.referent === o.id) && st.fromId);
  const teller = told ? w.people.find(x => x.id === told.fromId)?.name : undefined;
  const where = (w.sites.find(x => x.id === o.siteId) as { name?: string } | undefined)?.name;
  if (o.siteId === p.siteId) return alive(w, o) ? 'who lives here' : 'who is dead now';
  return teller ? `of whom ${teller} told me` : where ? `who lives at ${where}` : 'whom I know only by name';
}
/** A member of a constellation in her words; a person comes with what she knows of them. */
export function labelOf(w: NativeCivilization, p: NativePerson, ref: string): string | undefined {
  if (ref.startsWith('event:')) return EVENT_WORD[ref.slice(6)];
  if (ref.startsWith('deed:')) return `what was done there (${DO[ref.slice(5) as keyof typeof DO] ?? ref.slice(5)})`;
  if (ref.startsWith('site:')) return (w.sites.find(x => x.id === ref.slice(5)) as { name?: string } | undefined)?.name;
  if (ref.startsWith('cause:')) return undefined;
  const o = w.people.find(x => x.id === ref); if (o) return `${o.name}, ${knownAs(w, p, o)}`;
  if (ref.startsWith('life:')) return refNameOf(w, p, ref);
  const c = nativeConcepts(w).get(ref); if (c?.describe) return c.describe;
  return symName(symbolOf(w, p, ref));
}

/** How the whole sits with her, in the quality she felt most strongly in it (her imprints on it, averaged). */
export function feelingOf(c: Constellation): string | undefined {
  if (!c.feel) return undefined; let best = -1, v = 0; c.feel.forEach((x, i) => { if (Math.abs(x) > Math.abs(v)) { v = x; best = i; } });
  const ax = AXES[best]; return ax && v ? (POLES as Record<string, [string, string]>)[ax]?.[v > 0 ? 1 : 0] ?? ax : undefined;
}
/** She speaks the visitor's language perfectly and thinks in her own: a tie is said as an English clause with a subject, number-agreed, never as a tag hung on a name. */
const CLAUSE: Record<string, [string, string]> = {
  'who raised me': ['raised me', 'raised me'], 'my child': ['is my child', 'are my children'], 'who shares my parent': ['is my sibling', 'are my siblings'],
  'my mate': ['is my mate', 'are my mates'], 'once my mate': ['was once my mate', 'were once my mates'], 'who sleeps under my roof': ['sleeps under my roof', 'sleep under my roof'],
  'who lives here': ['lives here', 'live here'], 'who is dead now': ['is dead now', 'are dead now'],
};
function clauseOf(names: string[], k: string): string {
  const pl = names.length > 1, subj = list(names), c = CLAUSE[k];
  if (c) return `${subj} ${c[pl ? 1 : 0]}`;
  let m = /^of whom (.+) told me$/.exec(k); if (m) return `${m[1]} told me of ${subj}`;
  m = /^who lives at (.+)$/.exec(k); if (m) return `${subj} ${pl ? 'live' : 'lives'} at ${m[1]}`;
  return `I know ${subj} only by name`;
}
function peopleClause(w: NativeCivilization, p: NativePerson, ids: string[]): string[] {
  const by = new Map<string, string[]>();
  for (const id of ids) { const o = w.people.find(x => x.id === id); if (!o) continue; const k = knownAs(w, p, o); (by.get(k) ?? by.set(k, []).get(k)!).push(o.name); }
  return [...by].map(([k, ns]) => clauseOf(ns, k));
}
/** What she knows a thing from, as sentences a stranger can follow: how she knows it (bodily events first), where and with what it is found, who stands round it, and how it sits with her. */
export function companyOf(w: NativeCivilization, p: NativePerson, ref: string, name: string): string | undefined {
  const isPerson = ref.startsWith('person:'), me = isPerson ? w.people.find(x => x.id === ref.slice(7)) : undefined;
  const focal = isPerson ? ref.slice(7) : ref.startsWith('place:') ? `site:${ref.slice(6)}` : ref, c = constellationOf(w, p, focal); if (!c || !c.members.length) return undefined;
  const lab = (kind: string) => c.members.filter(m => m.kind === kind).map(m => labelOf(w, p, m.ref)).filter(Boolean) as string[];
  const ev = lab('event'), places = lab('place'), things = [...lab('tool'), ...lab('organism'), ...lab('thing')], deeds = lab('deed');
  const ppl = peopleClause(w, p, c.members.filter(m => m.kind === 'person').map(m => m.ref)), fl = feelingOf(c), out: string[] = [];
  if (me) out.push(`${cap(clauseOf([me.name], knownAs(w, p, me)))}.`);
  if (ev.length) out.push(`I know ${isPerson ? 'them' : 'it'} from ${list(ev.slice(0, 2))}.`);
  else if (!me) out.push(`I know ${name} only from what keeps company with it.`);
  if (places.length) out.push(`${isPerson ? 'You will find them' : 'It is found'} at ${list(places.slice(0, 2))}.`);
  if (ppl.length) out.push(`${cap(list(ppl.slice(0, 3)))}.`);
  if (things.length) out.push(`${isPerson ? 'They are' : 'It is'} bound up with ${list(things.slice(0, 3))}.`);
  if (deeds.length) out.push(`There is also ${list(deeds.slice(0, 2))}.`);
  if (fl) out.push(`${isPerson ? 'To me they feel' : 'To me it feels'} ${fl}.`);
  return out.join(' ');
}
export function explainThing(w: NativeCivilization, p: NativePerson, ref: string, name: string): string | undefined {
  const c = companyOf(w, p, ref, name); return c ? `${cap(name)} — you will not know it. ${c}` : undefined;
}
