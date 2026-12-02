// What a thing is called, and who gave it that name. The people have words for what they have handled (the forms spoken at contacts, native-gloss.ts): she says her own word for it,
// and where she has none, the word most used about it here, and only where there is none at all, a plain description. Who first said it, when, and how far it spread are read from the contacts.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { deriveGlossProfile, glossForm } from './native-gloss';

interface Naming { forms: Map<string, { n: number; first: { tick: number; by: string; id: string } }> }
const CACHE = new WeakMap<object, Map<string, Naming>>();
function namingOf(w: NativeCivilization, id: string): Naming {
  let m = CACHE.get(w); if (!m) { m = new Map(); CACHE.set(w, m); for (const e of w.episodes) if (e.referent && e.form?.length) { const k = e.referent, n = m.get(k) ?? { forms: new Map() }, f = e.form.join(' '), cur = n.forms.get(f); if (!cur) n.forms.set(f, { n: 1, first: { tick: e.tick, by: e.actor, id: e.id } }); else cur.n++; m.set(k, n); } }
  return m.get(id) ?? { forms: new Map() };
}
const plain = (w: NativeCivilization, id: string) => nativeConcepts(w).get(id)?.describe;
export const show = (w: NativeCivilization, form: string[] | string) => glossForm(Array.isArray(form) ? form : form.split(' '), w.glossProfile ?? deriveGlossProfile(w.descent));

/** Her word for it: the form she holds, else the one most used about it here. `own` says which. */
export function wordFor(w: NativeCivilization, p: NativePerson, id: string): { word: string; own: boolean } | undefined {
  const mine = p.known?.[id]?.form; if (mine?.length) return { word: show(w, mine), own: true };
  const top = [...namingOf(w, id).forms].sort((a, b) => b[1].n - a[1].n)[0]; return top ? { word: show(w, top[0]), own: false } : undefined;
}
/** How she names it aloud: her word with what it is, the first time; her word alone after; a description only if she has no word. */
export function thing(w: NativeCivilization, p: NativePerson, id: string, gloss = false): string {
  const wd = wordFor(w, p, id), d = plain(w, id);
  return wd ? (gloss && d ? `${wd.word}, ${d}` : wd.word) : d ?? 'something I have no word for';
}
/** Who gave it its name, when, how many say it so, and what else it is called: read from the contacts. */
export function nameHistory(w: NativeCivilization, p: NativePerson, id: string): { text: string; ids: string[] } | undefined {
  const n = namingOf(w, id), forms = [...n.forms].sort((a, b) => b[1].n - a[1].n), mine = wordFor(w, p, id); if (!forms.length || !mine) return undefined;
  const main = forms.find(([f]) => show(w, f) === mine.word) ?? forms[0]!, [, info] = main, coiner = w.people.find(q => q.id === info.first.by), years = Math.round((w.ticks - info.first.tick) / 960);
  const holders = w.people.filter(q => q.diedAt === undefined && q.known?.[id]?.form?.join(' ') === main[0]).length, others = forms.filter(([f]) => f !== main[0]).slice(0, 2).map(([f]) => show(w, f));
  const when = years <= 0 ? 'this year' : years === 1 ? 'a year ago' : `${years} years ago`;
  return { text: `${coiner ? `${coiner.name} was the first I know of to say ${mine.word}` : `${mine.word} was first said`}, ${when}${holders > 1 ? `, and ${holders} of us say it so now` : ''}${others.length ? `; some say ${others.join(' or ')} for it` : ''}.`, ids: [info.first.id, id] };
}

/** Every spoken form of it here, shown, so a word in speech can link to the thing. */
export const wordsOf = (w: NativeCivilization, id: string): string[] => [...namingOf(w, id).forms.keys()].map(f => show(w, f));
