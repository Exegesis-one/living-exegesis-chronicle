// A hunter's own telling of the hunt, read off what the record holds of her: what she went after and how often it went from her, where she goes,
// the day it turned on her, whether she was first to bring a kind down, the ground thinning, who hunts with her. Read-time only; no world is changed.
// Nothing here is made up: every line stands on a ledger entry, a wound, a first, a skill or a site's game. A hunter with none of these has no telling.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { referentName } from './native-musing';
import { roleOf } from './native-foraging';
import { firstOf } from './native-firsts';
import { holds } from './native-ecology';
import { hash } from './library';
import { encountersOf } from './native-encounters';

export interface HuntTelling { lines: string[]; quarry?: string; site?: string }
const pick = <T,>(key: string, xs: T[]): T => xs[hash(key) % xs.length]!;
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const times = (n: number) => n <= 1 ? 'once' : n === 2 ? 'twice' : n <= 6 ? 'a few times' : n <= 20 ? 'many times' : 'more times than I can count';
const ago = (w: NativeCivilization, t: number) => { const d = w.ticks - t; return d < 300 ? 'not long ago' : d < 1500 ? 'a good while back' : 'long ago'; };
const siteName = (w: NativeCivilization, id: string) => w.sites.find(s => s.id === id)?.name ?? 'there';

/** What she tells of the hunt, in her own voice. Empty when the record holds nothing of her hunting. */
export function huntTelling(w: NativeCivilization, p: NativePerson, only?: string): HuntTelling {
  const k = (s: string) => `${p.id}:hunt:${s}`, led = Object.entries(p.ledger ?? {}).filter(([id, l]) => id.startsWith('life:') && roleOf(w, id) === 'game' && l.work > 0 && (!only || id === only));
  if (!led.length) return { lines: [] };
  const lines: string[] = [];
  const [qid, q] = [...led].sort((a, b) => b[1].ok - a[1].ok || b[1].work - a[1].work)[0]!, quarry = referentName(w, p, qid, false, () => 0.5);
  const home = Object.entries(q.at).sort((a, b) => b[1] - a[1])[0]?.[0] ?? p.siteId, place = siteName(w, home), missed = q.work - q.ok;
  if (q.ok > 0) lines.push(pick(k('a'), [`I have brought down ${quarry} ${times(q.ok)}, mostly at ${place}.`, `${cap(quarry)} is what I go after at ${place}, and I have taken it ${times(q.ok)}.`, `At ${place} it is ${quarry} I hunt, and it has come to my hand ${times(q.ok)}.`]));
  else lines.push(pick(k('a'), [`I go after ${quarry} at ${place} and have never yet brought it down.`, `${cap(quarry)} has gone from me every time at ${place}, and I keep going back.`]));
  if (missed > 0 && q.ok > 0) lines.push(pick(k('b'), [`It has gone from me ${times(missed)} too, and nobody counts those.`, `${cap(times(missed))} I came home with nothing from it.`, `I lose it ${missed > q.ok ? 'more often than I land it' : 'less often than I land it'}.`]));
  // The days themselves, when the knot log holds them: each is a date, a place and how it came out.
  const days = encountersOf(w, p.id).filter(e => e.k === 'hunt');
  if (days.length >= 3) {
    let run = 0, best = 0; for (const d of days) { run = d.out === 0 ? run + 1 : 0; best = Math.max(best, run); }
    const win = days.findIndex(d => d.out === 1);
    if (best >= 4) lines.push(pick(k('s'), [`There was a stretch of ${best} days running when I came home with nothing, and nobody spoke of it.`, `I went out ${best} times in a row and brought back nothing.`]));
    if (win > 0) lines.push(pick(k('w'), [`It took me ${win + 1} tries before the first one came to my hand.`, `${cap(times(win))} I went out before I brought anything down.`]));
    else if (win === 0) lines.push('The very first time I went out, I brought one down.');
    const bad = [...days].reverse().find(d => d.out === -1);
    if (bad) lines.push(pick(k('t'), [`It turned on me at ${siteName(w, bad.site)}, ${ago(w, bad.t)}, and I came home carrying it.`, `${cap(ago(w, bad.t))}, at ${siteName(w, bad.site)}, the hunt went against me.`]));
    const mates2 = [...new Set(days.flatMap(d => d.with ?? []))].map(id => w.people.find(o => o.id === id)?.name).filter(Boolean) as string[];
    if (mates2.length) lines.push(`${mates2.slice(0, 3).join(' and ')} went out with me when we drove it.`);
  }
  const first = firstOf(w, 'taken', qid); if (first && first.by === p.id) lines.push(`I was the first anywhere to bring ${quarry} down. Nobody had before me, and everyone since has eaten from what I showed.`);
  const turned = q.turned ?? 0, hurt = w.lifeEvents?.filter(e => e.kind === 'wound' && e.personId === p.id && e.ref === 'cause:the hunt').pop();
  if ((turned > 0 || hurt) && !(days.length >= 3 && days.some(d => d.out === -1))) {
    const turnFirst = firstOf(w, 'turned', qid);
    lines.push(pick(k('c'), [`${cap(quarry)} turned on me${turned > 1 ? `, ${times(turned)}` : ''}${hurt ? `, and I carried it ${ago(w, hurt.tick)}` : ''}. A hunter learns what it costs when it turns.`, `There was a day ${quarry} turned and I was the one running${hurt ? `; that was ${ago(w, hurt.tick)}` : ''}.`]));
    if (turnFirst && turnFirst.by === p.id) lines.push(`I was the first anywhere it turned on. I told them what to look for, and they went out knowing.`);
  }
  const e = w.eco?.sites[home]; if (e && e.herb < 0.6 * e.kh) lines.push(pick(k('d'), [`The game at ${place} is thinner than it was. We walk farther for less.`, `There is less at ${place} each time I go. I do not say it loudly, but every hunter knows.`]));
  const mates = w.people.filter(o => o.id !== p.id && o.diedAt === undefined && o.siteId === home && (o.work?.['hunt'] ?? 0) > 3).length;
  if (holds(p, 'driving') && mates >= 2) lines.push(`We drive it together, ${mates + 1} of us, and one alone could not do it.`);
  else if (holds(p, 'trapping')) lines.push(`I set traps now, and let the traps work while I do other things.`);
  else if (mates >= 1) lines.push(`${mates === 1 ? 'One other hunts' : `${mates} others hunt`} there with me, and we do not take the same ground twice.`);
  return { lines, quarry, site: home };
}
