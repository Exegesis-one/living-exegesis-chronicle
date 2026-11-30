// What a gatherer tells of the plants she has been among, read from the knot log's rows (native-encounters.ts): the first things she found, the one that made her sick, the place that gave
// nothing after it had always given. Everyday gathering stays a count in her ledger and is told as a habit ("I go to the water every morning"), never as a scene. Read-time only.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { referentName } from './native-musing';
import { encountersOf, type Encounter } from './native-encounters';
import { hash } from './library';

const pick = <T,>(key: string, xs: T[]): T => xs[hash(key) % xs.length]!;
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const ago = (w: NativeCivilization, t: number) => { const d = w.ticks - t; return d < 300 ? 'not long ago' : d < 1500 ? 'a good while back' : 'long ago'; };
const siteName = (w: NativeCivilization, id: string) => w.sites.find(s => s.id === id)?.name ?? 'there';

export function gatherTelling(w: NativeCivilization, p: NativePerson, siteId?: string): string[] {
  const rows = encountersOf(w, p.id).filter((e): e is Encounter => e.k === 'gather' && !!e.ref && (!siteId || e.site === siteId)); if (!rows.length) return [];
  const k = (s: string) => `${p.id}:gather:${s}`, name = (id: string) => referentName(w, p, id, false, () => 0.5), lines: string[] = [];
  const firsts = rows.filter(e => e.why === 'first'), sick = rows.filter(e => e.why === 'sick'), dry = rows.filter(e => e.why === 'dry');
  const f0 = firsts[0]; if (f0) lines.push(pick(k('f'), [`The first thing I found at ${siteName(w, f0.site)} was ${name(f0.ref!)}. I did not know it, and I ate.`, `${cap(name(f0.ref!))} was the first I came on at ${siteName(w, f0.site)}, ${ago(w, f0.t)}.`]));
  if (firsts.length > 3) lines.push(pick(k('n'), [`I have come on ${firsts.length} things I had never found before. Each one I tried.`, `There were ${firsts.length} I met for the first time, and I went back to the ones that fed me.`]));
  const s0 = sick[sick.length - 1]; if (s0) lines.push(pick(k('s'), [`${cap(name(s0.ref!))} made me sick at ${siteName(w, s0.site)}, ${ago(w, s0.t)}. I do not take it the way I took it then.`, `I ate ${name(s0.ref!)} at ${siteName(w, s0.site)} and paid for it. ${cap(ago(w, s0.t))}, but I remember.`]));
  if (sick.length > 1) lines.push(`${cap(sick.length === 2 ? 'twice' : 'more than twice')} the ground has made me sick, and I learned the ones to leave.`);
  const d0 = dry[dry.length - 1]; if (d0) lines.push(pick(k('d'), [`${cap(name(d0.ref!))} had always been there at ${siteName(w, d0.site)}. ${cap(ago(w, d0.t))} I went and it was not.`, `I went for ${name(d0.ref!)} at ${siteName(w, d0.site)}, as I always had, and came home with nothing.`]));
  return lines;
}
