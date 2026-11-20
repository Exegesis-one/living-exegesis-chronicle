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
  const ax = AXES[best]; return ax && v ? `it sits with me as something ${(POLES as Record<string, [string, string]>)[ax]?.[v > 0 ? 1 : 0] ?? ax}` : undefined;
}
/** What she knows a thing from: what it goes with, in order of what a stranger is likeliest to share (bodily events first, then places and people, then things), and how it sits with her. */
const PLURAL = (t: string) => t.replace(/^who lives\b/, 'who live').replace(/^who sleeps\b/, 'who sleep').replace(/^who is\b/, 'who are').replace(/^of whom\b/, 'of whom');
/** People grouped by what she knows of them, so a household is one clause and not three. */
function peopleClause(w: NativeCivilization, p: NativePerson, ids: string[]): string[] {
  const by = new Map<string, string[]>();
  for (const id of ids) { const o = w.people.find(x => x.id === id); if (!o) continue; const k = knownAs(w, p, o); (by.get(k) ?? by.set(k, []).get(k)!).push(o.name); }
  return [...by].map(([k, ns]) => ns.length > 1 ? `${list(ns)}, ${PLURAL(k)}` : `${ns[0]}, ${k}`);
}
/** What she knows a thing from: what it goes with, in order of what a stranger is likeliest to share (bodily events first, then places and people, then things), and how it sits with her. */
export function companyOf(w: NativeCivilization, p: NativePerson, ref: string, name: string): string | undefined {
  const focal = ref.startsWith('person:') ? ref.slice(7) : ref.startsWith('place:') ? `site:${ref.slice(6)}` : ref, c = constellationOf(w, p, focal); if (!c || !c.members.length) return undefined;
  const lab = (kind: string) => c.members.filter(m => m.kind === kind).map(m => labelOf(w, p, m.ref)).filter(Boolean) as string[];
  const ev = lab('event'), people = peopleClause(w, p, c.members.filter(m => m.kind === 'person').map(m => m.ref)), rest = [...lab('place'), ...people, ...lab('tool'), ...lab('organism'), ...lab('deed'), ...lab('thing')], fl = feelingOf(c);
  const isPerson = ref.startsWith('person:'), lead = ev.length ? `I know ${name} from ${list(ev.slice(0, 2))}` : isPerson ? `I know ${name} from the company they keep` : `I know ${name} only from what it keeps company with`;
  return `${lead}${rest.length ? `, and from ${list(rest.slice(0, 3))}` : ''}.${fl ? ` ${cap(fl)}.` : ''}`;
}
export function explainThing(w: NativeCivilization, p: NativePerson, ref: string, name: string): string | undefined {
  const c = companyOf(w, p, ref, name); return c ? `${cap(name)} — you will not know it. ${c}` : undefined;
}
