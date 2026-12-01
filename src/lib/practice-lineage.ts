import type { NativeCivilization, NativePerson } from './native-civilization';
import type { Tech } from './native-technique';

/** One recorded practice a person holds, with only the provenance the record keeps:
 * its own recorded name and tick, the practice it was taught from, the practice it was
 * joined with (`mix`), and the far-off person it was learned from (`far`). Nothing is
 * filled in when a link is missing. */
export interface PracticeLine {
  id: string; name: string; domain: string; tick: number;
  from?: { name: string; holder?: string };
  mix?: { name: string; holder?: string };
  far?: { person: string; place?: string };
}

const INDEX = new WeakMap<object, Map<string, { t: Tech; holder: NativePerson }>>();
const index = (w: NativeCivilization) => {
  const hit = INDEX.get(w); if (hit) return hit;
  const m = new Map<string, { t: Tech; holder: NativePerson }>();
  for (const p of w.people) for (const t of p.tech ?? []) if (!m.has(t.id) || t.by === p.id) m.set(t.id, { t, holder: p });
  INDEX.set(w, m); return m;
};
const nameOf = (w: NativeCivilization, id: string) => w.people.find(p => p.id === id)?.name;

/** Hearth practices, and any practice (one line per distinct recorded name and provenance) that was hybridised or learned from afar, newest first. */
export function practiceLines(w: NativeCivilization, person: NativePerson, limit = 6): PracticeLine[] {
  const idx = index(w), at = w.ticks;
  return (person.tech ?? []).filter(t => t.tick <= at && (t.domain === 'hearth' || t.mix || t.far))
    .sort((a, b) => b.tick - a.tick || a.id.localeCompare(b.id)).filter((t, i, all) => all.findIndex(o => o.name === t.name && o.from === t.from && o.mix === t.mix && o.far === t.far) === i).slice(0, limit).map(t => {
      const line: PracticeLine = { id: t.id, name: t.name, domain: t.domain, tick: t.tick };
      const link = (id: string | undefined) => { const r = id ? idx.get(id) : undefined; if (!r) return undefined; const holder = nameOf(w, r.t.by); return holder ? { name: r.t.name, holder } : { name: r.t.name }; };
      const from = link(t.from), mix = link(t.mix);
      if (from) line.from = from;
      if (mix) line.mix = mix;
      if (t.far) { const who = w.people.find(p => p.id === t.far); if (who) { const place = w.sites.find(s => s.id === who.siteId)?.name; line.far = place ? { person: who.name, place } : { person: who.name }; } }
      return line;
    });
}
