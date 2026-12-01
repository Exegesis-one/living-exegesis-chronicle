// Why a person wants what they want, read from the record: the death, bond, deed or inheritance that left them wanting it.
// Never new history: each finder returns a clause only if a real record bears on this person, with the ids it came from.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { DO, WHY } from './native-deed-testimony';
import { hash } from './library';

export interface Because { text: string; ids: string[]; who?: NativePerson }
export type Want = 'food' | 'bond' | 'standing' | 'guilt' | 'sore' | 'child';
const by = (w: NativeCivilization, id: string) => w.people.find(q => q.id === id);
const site = (w: NativeCivilization, id: string) => w.sites.find(s => s.id === id)?.name ?? 'here';
const yrs = (w: NativeCivilization, t: number) => { const y = Math.round((w.ticks - t) / 960); return y <= 0 ? 'this year' : y === 1 ? 'a year ago' : `${y} years ago`; };
const pick = <T,>(w: NativeCivilization, p: NativePerson, k: string, xs: T[]) => xs[hash(`${w.descent.seed}:${p.id}:${k}`) % xs.length]!;
const parents = (w: NativeCivilization, p: NativePerson) => (p.parentIds ?? []).map(id => by(w, id)).filter((q): q is NativePerson => !!q);

export function becauseOf(w: NativeCivilization, p: NativePerson, want: Want, other?: NativePerson): Because | undefined {
  const deeds = w.mores?.deeds ?? [], estates = w.property?.estates ?? [];
  if (want === 'food') {
    for (const q of parents(w, p)) {
      const e = estates.find(x => x.from === q.id); if (!e) continue;
      const mine = e.heirs.find(h => h.id === p.id), heirs = e.heirs.map(h => by(w, h.id)?.name).filter((n): n is string => !!n && n !== p.name);
      if (!mine) return { text: heirs.length ? `When ${q.name} died, what ${q.name} had laid by went to ${heirs[0]}, not to me` : `When ${q.name} died, what ${q.name} had laid by was put in the ground with ${q.name} and nothing came to me`, ids: [e.id, q.id] };
      if (e.store < 0.8) return { text: `${q.name} left little when they died, and I had my share of little`, ids: [e.id, q.id] };
    }
    const stolen = deeds.filter(d => d.kind === 'steal' && d.victims.includes(p.id)).at(-1);
    if (stolen) { const a = by(w, stolen.actor); return { text: `${a?.name ?? 'Someone'} ${DO.steal} at ${site(w, stolen.siteId)} ${yrs(w, stolen.tick)}, and what was taken was mine`, ids: [stolen.id], ...(a && a.id !== p.id ? { who: a } : {}) }; }
    const fouled = deeds.filter(d => d.kind === 'befoul' && d.victims.includes(p.id) && d.found).at(-1);
    if (fouled) return { text: `The water at ${site(w, fouled.siteId)} was fouled ${yrs(w, fouled.tick)}, and we have not been well fed since`, ids: [fouled.id] };
    const gone = parents(w, p).find(q => q.diedAt !== undefined);
    if (gone) return { text: `${gone.name} used to bring in more than I do, and ${gone.name} is gone`, ids: [gone.id] };
    return undefined;
  }
  if (want === 'bond') {
    const b = (w.bonds ?? []).filter(x => x.endedAt !== undefined && (x.a === p.id || x.b === p.id)).at(-1);
    if (b) { const q = by(w, b.a === p.id ? b.b : b.a); if (q) return q.diedAt !== undefined ? { text: `${q.name} and I shared a roof until ${q.name} died`, ids: [q.id], who: q } : { text: `${q.name} and I shared a roof, and then we did not`, ids: [q.id], who: q }; }
    const dead = parents(w, p).find(q => q.diedAt !== undefined); if (dead) return { text: `${dead.name} raised me, and ${dead.name} is dead`, ids: [dead.id], who: dead };
    const from = p.trail?.[0]?.[1]; if (from && from !== p.siteId) return { text: `I came here from ${site(w, from)}, and the people I knew there are not here`, ids: [from] };
    return undefined;
  }
  if (want === 'standing') {
    for (const q of parents(w, p)) { const d = deeds.find(x => x.actor === q.id && x.found && (x.response === 'shun' || x.response === 'expel')); if (d) return { text: `${q.name} ${DO[d.kind]} at ${site(w, d.siteId)}, and the place ${d.response === 'shun' ? 'turned its back on' : 'put out'} ${q.name}; some of that has stayed on me`, ids: [d.id, q.id] }; }
    const own = deeds.find(x => x.actor === p.id && x.found && x.response); if (own) return { text: `I ${DO[own.kind]} at ${site(w, own.siteId)}, and have not been counted since`, ids: [own.id] };
    return undefined;
  }
  if (want === 'guilt') {
    const d = deeds.filter(x => x.actor === p.id).at(-1); if (!d) return undefined;
    return { text: `I ${DO[d.kind]} at ${site(w, d.siteId)} ${yrs(w, d.tick)}${d.motive && WHY[d.motive] ? `, ${WHY[d.motive]}` : ''}`, ids: [d.id] };
  }
  if (want === 'sore' && other) {
    const d = deeds.filter(x => x.actor === other.id && x.victims.includes(p.id)).at(-1); if (d) return { text: `${other.name} ${DO[d.kind]} at ${site(w, d.siteId)} ${yrs(w, d.tick)}, and it fell on me`, ids: [d.id], who: other };
    const e = estates.find(x => x.contested?.includes(p.id) || x.contested?.includes(other.id)); if (e && (e.heirs.some(h => h.id === other.id) || e.contested?.includes(other.id))) return { text: `${other.name} and I quarrelled over what ${by(w, e.from)?.name ?? 'the dead'} left`, ids: [e.id], who: other };
    return undefined;
  }
  if (want === 'child' && other) {
    const mate = (w.people.find(q => q.id !== p.id && other.parentIds?.includes(q.id)));
    if (mate) return mate.diedAt !== undefined ? { text: `${mate.name}, who made ${other.name} with me, is dead`, ids: [mate.id], who: mate } : { text: `${mate.name} and I made ${other.name}`, ids: [mate.id], who: mate };
    return undefined;
  }
  void pick; return undefined;
}
