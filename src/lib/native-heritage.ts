// What a person has of the past, and how she has it. Read-time only; never saved, never invents history.
// Everything she can say here is a real record (deeds, customs begun, estates passed, houses raised, what a forebear worked out) belonging to someone in her descent,
// and she has it only as the telling reached her: her parent's life she has fairly whole, her parent's parent's less, and further back the names and the
// events drop away by a fixed chance per generation (the record keeps them; she does not). Each thing comes with how it came to her.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { DO, NOT } from './native-deed-testimony';
import { hash } from './library';

export interface Heritage { text: string; ids: string[]; gen: number }
const YEAR = 960, KEEP = 0.62;
const MET: Record<string, string> = { ridicule: 'made light of it', shun: 'turned their backs on the doer', repair: 'made the doer put it right', expel: 'put the doer out', hide: 'kept it quiet', accuse: 'laid it on another' };
const u = (w: NativeCivilization, ...k: string[]) => (hash(`${w.descent.seed}:${k.join(':')}`) % 1000) / 1000;

function when(w: NativeCivilization, p: NativePerson, tick: number): string {
  if (p.bornAt !== undefined && tick < p.bornAt) return 'before I was born';
  const y = Math.round((w.ticks - tick) / YEAR); return y <= 0 ? 'this year' : y === 1 ? 'a year ago' : `${y} years ago`;
}
/** The forebears she still has by name, nearest first: a parent is known; each step further back is kept only by chance, and only through a link she has. */
export function forebears(w: NativeCivilization, p: NativePerson, max = 4): { q: NativePerson; gen: number; via: NativePerson | undefined }[] {
  const by = new Map(w.people.map(q => [q.id, q] as const)), out: { q: NativePerson; gen: number; via: NativePerson | undefined }[] = [];
  let level: { q: NativePerson; via: NativePerson | undefined }[] = [{ q: p, via: undefined }];
  for (let gen = 1; gen <= max; gen++) {
    const next: typeof level = [];
    for (const { q: child } of level) for (const id of child.parentIds ?? []) {
      const q = by.get(id); if (!q || out.some(o => o.q.id === q.id)) continue;
      if (gen > 1 && u(w, p.id, 'keeps', q.id) >= Math.pow(KEEP, gen - 1)) continue;
      out.push({ q, gen, via: gen === 1 ? undefined : child }); next.push({ q, via: child });
    }
    level = next;
  }
  return out;
}

function eventsOf(w: NativeCivilization, p: NativePerson, q: NativePerson): { tick: number; text: string; ids: string[] }[] {
  const out: { tick: number; text: string; ids: string[] }[] = [], by = new Map(w.people.map(x => [x.id, x] as const));
  const site = (id: string) => w.sites.find(s => s.id === id)?.name ?? 'this place';
  for (const d of w.mores?.deeds ?? []) {
    if (d.kind === 'infect') continue;
    if (d.actor === q.id && (d.found || p.id === q.id)) out.push({ tick: d.tick, ids: [d.id, d.siteId], text: `${q.name} ${DO[d.kind]} at ${site(d.siteId)}${d.motive ? `, for ${d.motive === 'want' ? 'want' : d.motive === 'rank' ? 'rank' : d.motive}` : ''}${d.response && MET[d.response] ? `, and the place ${MET[d.response]}` : ''}` });
    else if (d.victims.includes(q.id) && d.victims.length <= 8 && (d.found || d.victims.includes(p.id))) out.push({ tick: d.tick, ids: [d.id], text: `${by.get(d.actor)?.name ?? 'Someone'} ${DO[d.kind]} at ${site(d.siteId)}, and it fell on ${q.name}` });
  }
  for (const e of w.property?.estates ?? []) if (e.from === q.id) {
    const heirs = e.heirs.map(h => h.id === p.id ? 'me' : by.get(h.id)?.name).filter((n): n is string => !!n).slice(0, 3);
    if (heirs.length) out.push({ tick: e.tick, ids: [e.id, ...e.heirs.slice(0, 3).map(h => h.id)], text: `When ${q.name} died what ${q.name} left went to ${heirs.length > 1 ? `${heirs.slice(0, -1).join(', ')} and ${heirs.at(-1)}` : heirs[0]}${e.contested?.length ? ', and not without quarrel' : ''}` });
  }
  for (const s of Object.values(w.shelters?.at ?? {})) if (s.by.includes(q.id)) out.push({ tick: s.since, ids: [s.id], text: `${q.name} ${s.by.length > 1 ? 'was among those who raised' : 'raised'} ${p.home === s.id ? 'the house I sleep in' : `a ${s.kind === 'hall' ? 'gathering hall' : s.kind === 'workshop' ? 'workshop' : 'house'}`}` });
  for (const n of w.mores?.norms ?? []) if (n.by === q.id) out.push({ tick: n.since, ids: [n.id, n.siteId], text: `${q.name} was the first at ${site(n.siteId)} to hold that none should ${NOT[n.kind]}, and it became the custom there` });
  for (const r of q.dayRing ?? []) if (r.src && !r.src.includes(':') && (r.kind === 'devise' || r.kind === 'copyerr')) out.push({ tick: r.t, ids: [r.with ?? q.id], text: `${q.name} ${r.kind === 'devise' ? 'worked out' : 'learned, and altered in the copying,'} the ${r.src}${r.obj ? `, against what is ${r.obj}` : ''}` });
  return out;
}

/** What she has of the past, nearest first: each item names what happened, when, to whom, and how it reached her. */
export function heritageOf(w: NativeCivilization, p: NativePerson): Heritage[] {
  const items: Heritage[] = [];
  for (const { q, gen, via } of forebears(w, p)) {
    const ev = eventsOf(w, p, q).sort((a, b) => hash(`${p.id}:${a.text}`) - hash(`${p.id}:${b.text}`)).slice(0, gen === 1 ? 3 : 2);
    ev.forEach((e, i) => {
      const lead = i > 0 ? '' : gen === 1 ? `${q.name} is the one I came from. ` : gen === 2 ? `${q.name} came before ${via?.name ?? 'the one I came from'}. ` : `Further back, they say, there was ${q.name}. `;
      const how = gen === 1 ? (p.bornAt !== undefined && e.tick >= p.bornAt ? 'I lived through it.' : `I had it from ${q.name} and from those who raised me.`) : gen === 2 ? `It came to me through ${via?.name ?? 'the one I came from'}.` : `It has come down through ${via?.name ?? 'others'} and has worn; I may have parts of it wrong.`;
      items.push({ text: `${lead}${e.text}, ${when(w, p, e.tick)}. ${how}`, ids: [q.id, ...e.ids], gen });
    });
  }
  return items;
}
