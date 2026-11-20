// Telling to someone who is not from here. A person who knows the listener is a stranger does not just say a name: she stops, says who
// the person is to her (kin, mate, whose friend), what they are known for, and where they are, and does the same for a place or a
// food. Everything comes from the record: parentage, bonds, who taught whom, what a person keeps doing, where they sleep.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { occupationOf } from './native-works';

const site = (w: NativeCivilization, id: string) => (w.sites.find(s => s.id === id) as { name?: string } | undefined)?.name ?? 'that place';
const cap = (t: string) => t.replace(/^\S/, c => c.toUpperCase());
const word = (o: NativePerson, f: string, m: string, n: string) => o.sex === 'female' ? f : o.sex === 'male' ? m : n;
const OBJ = (o: NativePerson) => word(o, 'her', 'him', 'them');

/** What this person is to her, in her own household's terms; undefined if the record has nothing close. */
export function relationTo(w: NativeCivilization, p: NativePerson, o: NativePerson): string | undefined {
  if (p.parentIds?.includes(o.id)) return `the one who ${word(o, 'bore and reared', 'reared', 'reared')} me`;
  if (o.parentIds?.includes(p.id)) return `my ${word(o, 'daughter', 'son', 'child')}`;
  if ((p.parentIds ?? []).some(x => o.parentIds?.includes(x))) return `my ${word(o, 'sister', 'brother', 'sibling')}`;
  const bond = (w.bonds ?? []).find(b => (b.a === p.id && b.b === o.id) || (b.b === p.id && b.a === o.id));
  if (bond) return bond.endedAt ? 'who was once my mate' : 'my mate';
  const parents = (p.parentIds ?? []).map(id => w.people.find(x => x.id === id)).filter((x): x is NativePerson => !!x);
  for (const par of parents) {
    const pw = word(par, 'mother', 'father', 'parent');
    if ((w.bonds ?? []).some(b => (b.a === par.id && b.b === o.id) || (b.b === par.id && b.a === o.id))) return `who keeps house with my ${pw}`;
    const skill = Object.entries(o.learnt ?? {}).find(([, v]) => v.from === par.id)?.[0] ?? Object.entries(par.learnt ?? {}).find(([, v]) => v.from === o.id)?.[0];
    if (skill) return `close to my ${pw}, for ${(o.learnt ?? {})[skill]?.from === par.id ? `my ${pw} showed ${OBJ(o)} ${skill}` : `${OBJ(o)} showed my ${pw} ${skill}`}`;
    if (par.parentIds?.includes(o.id)) return `my ${pw}'s ${word(o, 'mother', 'father', 'parent')}`;
  }
  const kids = w.people.filter(x => o.parentIds?.includes(x.id) || x.parentIds?.includes(o.id));
  if (kids.some(k => p.parentIds?.includes(k.id) || k.parentIds?.includes(p.id) || (k.parentIds ?? []).some(x => (p.parentIds ?? []).includes(x)))) return 'of my family, though distantly';
  return undefined;
}
const ACT: Record<string, string> = { gather: 'who gathers for the rest', hunt: 'who hunts', build: 'who builds', keep: 'who keeps what the rest of us lay by', lead: 'whom the others follow' };
export function knownFor(o: NativePerson): string | undefined {
  const occ = occupationOf(o); if (occ === 'general') return undefined;
  return occ.startsWith('make:') ? `who makes things for ${occ.slice(5)}` : ACT[occ];
}
/** "Nå lo, yes, excuse me, you would not know her. She is …" — said once, before the rest. */
export function introPerson(w: NativeCivilization, p: NativePerson, id: string): string {
  const o = w.people.find(x => x.id === id); if (!o) return '';
  const name = cap(o.name), rel = relationTo(w, p, o), known = knownFor(o), here = o.diedAt !== undefined ? 'who is dead now' : o.siteId === p.siteId ? 'who sleeps where I do' : `who sleeps at ${site(w, o.siteId)}`;
  const parts = [rel, known, rel || known ? undefined : here].filter(Boolean) as string[], one = !rel && known ? 'one ' : '';
  const lead = `${name} — yes, excuse me, you would not know ${OBJ(o)}`;
  return parts.length ? `${lead}. ${name} is ${one}${parts.join(', ')}.` : `${lead}. ${name} is only someone I know.`;
}
export function introPlace(w: NativeCivilization, p: NativePerson, siteId: string): string {
  const here = w.people.filter(x => x.diedAt === undefined && x.siteId === siteId).length, name = cap(site(w, siteId));
  return `${name} — you will not know it. ${siteId === p.siteId ? 'It is where I sleep' : 'It is a place I have been'}${here ? `, and ${here} of us live there` : ', and no one lives there now'}.`;
}
export function introFood(name: string): string { return `${cap(name)} — you will not know it. It is a thing we eat here, and I will tell you what it has been to me.`; }
