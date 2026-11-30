// Walking and finding, told from the knot map that is already kept (native-journey.ts): `trail` is each place she came to new, with why when something moved her; `firsts` is each thing she
// first took in at a place. Nothing is added to a world for this; a path through the wood is read as what she first met along it, in the order she met it. Read-time only.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { referentName } from './native-musing';
import { hash } from './library';

const pick = <T,>(key: string, xs: T[]): T => xs[hash(key) % xs.length]!;
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const ago = (w: NativeCivilization, t: number) => { const d = w.ticks - t; return d < 300 ? 'not long ago' : d < 1500 ? 'a good while back' : 'long ago'; };
const siteName = (w: NativeCivilization, id: string) => w.sites.find(s => s.id === id)?.name ?? 'there';
const WHY: Record<string, string> = { exile: 'I was sent away', mate: 'I went to be with the one I chose', hurt: 'I was hurt where I was and would not stay' };
const list = (xs: string[]) => xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;

/** What she tells of a place she walked: how she came to it and the first things she met there, in order. */
export function pathTelling(w: NativeCivilization, p: NativePerson, siteId: string, part: 'arrival' | 'met' | 'both' = 'both'): string[] {
  const lines: string[] = [], k = (s: string) => `${p.id}:path:${siteId}:${s}`, place = siteName(w, siteId);
  const trail = p.trail ?? [], at = trail.findIndex(t => t[1] === siteId);
  if (part !== 'met' && at > 0) { const t = trail[at]!, from = siteName(w, trail[at - 1]![1]), why = t[2] ? WHY[t[2]] ?? t[2] : undefined; lines.push(pick(k('a'), [`I came to ${place} from ${from}, ${ago(w, t[0])}${why ? `; ${why}` : ''}.`, `${cap(ago(w, t[0]))} I walked from ${from} to ${place}${why ? `. ${cap(why)}` : ''}.`])); }
  if (part === 'arrival') return lines;
  const met = (p.firsts ?? []).filter(f => f[1] === siteId).sort((a, b) => a[0] - b[0]), seen = new Set<string>(), named: string[] = [];
  for (const f of met) { if (!f[2].startsWith('life:')) continue; const n = referentName(w, p, f[2], false, () => 0.5); if (!n || seen.has(n) || /left in the ground|prints in the stone|faint prints/.test(n)) continue; seen.add(n); named.push(n); if (named.length === 3) break; }
  if (named.length) lines.push(pick(k('f'), [`The first things I met at ${place} were ${list(named)}.`, `Walking ${place}, I came on ${list(named)} before anything else.`]));
  if (met.length > 12) lines.push(`I have met ${met.length} kinds of thing at ${place}, and I still do not know them all.`);
  return lines;
}
