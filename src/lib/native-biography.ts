// A life told in order from the knot record, childhood first: who she was born to and what became of them, what hurt her while she was small and what that taught her to expect,
// how the first people she dealt with went (the engine's attachment), what has marked her since, who she holds against, who she has lived and raised with.
// Nothing here is invented: each sentence is read from parents, bonds, wounds, grievances, contacts or deaths, and says only what that record bears. The makeup (trust, grudge, dread of want)
// is stated together with the event that made it, so a want can be told as a consequence.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { attachOf, resentOf } from './native-psyche';
import { LEARNING_PERIOD } from './native-power';

const YEAR = 960;
export interface Chapter { text: string; ids: string[]; who?: string }
export interface Makeup { wary: boolean; open: boolean; hungerScar?: { tick: number; what: string; id: string }; childWound?: { tick: number; text: string; id: string }; orphaned?: NativePerson; grudge?: { other: NativePerson; why?: string; id: string }; end: number }
const by = (w: NativeCivilization, id: string) => w.people.find(q => q.id === id);
const site = (w: NativeCivilization, id: string) => w.sites.find(s => s.id === id)?.name ?? 'here';
const yearsAgo = (w: NativeCivilization, t: number) => { const y = Math.round((w.ticks - t) / YEAR); return y <= 0 ? 'this year' : y === 1 ? 'a year ago' : `${y} years ago`; };
const ageWord = (p: NativePerson, t: number) => { const a = t - (p.bornAt ?? t); return a < LEARNING_PERIOD ? 'still small' : `${Math.max(1, Math.round(a / YEAR))} ${Math.round(a / YEAR) <= 1 ? 'year' : 'years'} old`; };
const list = (xs: string[]) => xs.length < 2 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;

/** What a wound was, in her words: the cause the engine recorded, said in the way she would. */
function woundPhrase(w: NativeCivilization, p: NativePerson, ref: string, said?: string): { text: string; hunger?: string } {
  const c = ref.replace(/^cause:/, '');
  if (c === 'the hunt') return { text: 'the hunt failed us', hunger: 'the hunt' };
  if (c === 'foul water') return { text: 'the water went bad', hunger: undefined as unknown as string };
  if (c === 'exposure') { const o = said?.startsWith('person:') ? by(w, said.slice(7)) : undefined; return { text: o ? `${o.name} left me out in the weather` : 'the cold and wet found me with no cover' }; }
  if (c.startsWith('food:')) { const t = (nativeConcepts(w).get(c.slice(5))?.describe ?? 'what there was'); return { text: `we ran short and what I could get was ${t}`, hunger: t }; }
  if (c.startsWith('life:')) { const t = (nativeConcepts(w).get(c)?.describe ?? 'something I ate'); return { text: `${t} made me ill` }; }
  if (c.startsWith('person:')) { const o = by(w, c.slice(7)); return { text: o ? `${o.name} hurt me` : 'someone hurt me' }; }
  return { text: 'something went badly wrong' };
}

export function makeupOf(w: NativeCivilization, p: NativePerson): Makeup {
  const born = p.bornAt ?? 0, imp = (w.lifeEvents ?? []).find(e => e.personId === p.id && e.kind === 'imprint'), end = imp?.tick ?? born + LEARNING_PERIOD + 150;
  const a = attachOf(p), m: Makeup = { wary: a < 0.52, open: a > 0.6, end };
  const early = (w.lifeEvents ?? []).filter(e => e.personId === p.id && e.kind === 'wound' && e.tick <= end && e.ref).sort((x, y) => x.tick - y.tick);
  for (const e of early) { const ph = woundPhrase(w, p, e.ref!, e.said); if (!m.childWound) m.childWound = { tick: e.tick, text: ph.text, id: e.id }; if (ph.hunger && !m.hungerScar) m.hungerScar = { tick: e.tick, what: ph.hunger, id: e.id }; }
  m.orphaned = (p.parentIds ?? []).map(id => by(w, id)).filter((q): q is NativePerson => !!q && q.diedAt !== undefined && q.diedAt <= end)[0];
  const g = Object.entries(p.grudge ?? {}).sort((x, y) => y[1] - x[1])[0]; const o = g ? by(w, g[0]) : undefined;
  if (o && g) { const gv = (w.lifeEvents ?? []).filter(e => e.personId === p.id && e.kind === 'grievance' && e.other === o.id).at(-1), wd = gv?.ref ? (w.lifeEvents ?? []).find(e => e.id === gv.ref) : undefined; m.grudge = { other: o, id: gv?.id ?? o.id, ...(wd?.ref ? { why: woundPhrase(w, p, wd.ref, wd.said).text } : {}) }; }
  return m;
}

/** The life in order, one chapter per turn of it. */
export function chaptersOf(w: NativeCivilization, p: NativePerson): Chapter[] {
  if (p.bornAt === undefined) return [];
  const out: Chapter[] = [], mk = makeupOf(w, p), ev = (w.lifeEvents ?? []).filter(e => e.personId === p.id), parents = (p.parentIds ?? []).map(id => by(w, id)).filter((q): q is NativePerson => !!q);
  // 1. Beginning: born at a place to these people, and what became of them while she was small.
  { const names = parents.map(q => q.name), dead = parents.filter(q => q.diedAt !== undefined), live = parents.filter(q => q.diedAt === undefined);
    let t = `I was born at ${site(w, p.siteId)} ${yearsAgo(w, p.bornAt)}${names.length ? `, to ${list(names)}` : ''}.`;
    for (const q of dead) t += ` I lost ${q.name} when I was ${ageWord(p, q.diedAt!)}${q.cause && q.cause !== 'age' ? `, of ${q.cause}` : ''}.`;
    if (dead.length && !live.length) t += ' After that there was no one of my own blood to go to.'; else if (dead.length && live.length) t += ` After that I had only ${list(live.map(q => q.name))}.`;
    out.push({ text: t, ids: [p.id, ...parents.map(q => q.id)] }); }
  // 2. Childhood: what hurt, and how the first people she dealt with went, which is what set how she goes toward others.
  { const kid = ev.filter(e => e.kind === 'wound' && e.tick <= mk.end && e.ref).slice(0, 4), parts = [...new Set(kid.map(e => woundPhrase(w, p, e.ref!, e.said).text))].slice(0, 3), ids = kid.map(e => e.id);
    const first = w.episodes.filter(e => (e.actor === p.id || e.listener === p.id) && e.tick <= mk.end), good = first.filter(e => e.success).length;
    let t = parts.length ? `While I was small, ${list(parts)}. ` : '';
    if (first.length >= 3) { t += good / first.length >= 0.55 ? `The first people I had dealings with mostly met me halfway, and so ${mk.open ? 'I go toward people before I know them' : 'I give people a hearing'}.` : `Of the first people I had dealings with, most of it came to nothing, and so ${mk.wary ? 'I keep back until I know someone' : 'I do not expect much of a stranger'}.`; ids.push(...first.slice(0, 2).map(e => e.id)); }
    if (t) out.push({ text: t.trim(), ids }); }
  // 3. Since: what has marked her again, counted by kind, and the one she holds against.
  { const later = ev.filter(e => e.kind === 'wound' && e.tick > mk.end && e.ref), by_: Record<string, number> = {}; for (const e of later) { const k = woundPhrase(w, p, e.ref!, e.said).text; by_[k] = (by_[k] ?? 0) + 1; }
    const top = Object.entries(by_).sort((x, y) => y[1] - x[1]).slice(0, 2); let t = '';
    if (top.length) t += `Since then ${list(top.map(([k, n]) => `${k}${n > 1 ? ` ${n === 2 ? 'twice' : `${n} times`}` : ''}`))}. `;
    if (mk.grudge) t += mk.grudge.why ? `When ${mk.grudge.why} I blamed ${mk.grudge.other.name}, and I have not stopped.` : `I hold ${mk.grudge.other.name} against it all, and it has not worn away.`;
    if (t) out.push({ text: t.trim().replace(/^Since then (.*)\. When/, 'Since then $1. When'), ids: [...later.slice(0, 3).map(e => e.id), ...(mk.grudge ? [mk.grudge.id, mk.grudge.other.id] : [])], ...(mk.grudge ? { who: mk.grudge.other.id } : {}) }); }
  // 4. Who she has lived and raised with.
  { const bonds = (w.bonds ?? []).filter(b => b.a === p.id || b.b === p.id).sort((x, y) => x.tick - y.tick), kids = w.people.filter(q => q.parentIds?.includes(p.id));
    const bit = bonds.map(b => { const o = by(w, b.a === p.id ? b.b : b.a); if (!o) return ''; return b.endedAt !== undefined ? `${o.name} and I shared a roof from ${yearsAgo(w, b.tick)}${o.diedAt !== undefined ? ' until they died' : ', until we parted'}` : `${o.name} and I have shared a roof since ${yearsAgo(w, b.tick)}`; }).filter(Boolean);
    let t = bit.length ? `${bit.join('. ')}. ` : ''; if (kids.length) t += `I have ${kids.length === 1 ? 'a child' : `${kids.length} children`}${kids.length <= 3 ? `: ${list(kids.map(k => k.name))}` : ''}${kids.some(k => k.diedAt !== undefined) ? `, and ${kids.filter(k => k.diedAt !== undefined).length === 1 ? 'one is dead' : 'some are dead'}` : ''}.`;
    if (t) out.push({ text: t.trim(), ids: [...bonds.map(b => b.a === p.id ? b.b : b.a), ...kids.map(k => k.id)] }); }
  return out;
}

/** The root of a want in the first years, said as the want's beginning (nothing if she has none). */
export function rootOf(w: NativeCivilization, p: NativePerson, want: 'food' | 'bond' | 'standing' | 'sore'): { text: string; ids: string[] } | undefined {
  const m = makeupOf(w, p);
  if (want === 'food' && m.hungerScar) return { text: `I went short while I was small, when ${m.childWound?.text ?? 'the food failed'}, and I have never trusted a full store since`, ids: [m.hungerScar.id] };
  if (want === 'bond' && m.orphaned) return { text: `${m.orphaned.name} died while I was small`, ids: [m.orphaned.id] };
  if (want === 'bond' && m.wary) return { text: 'I learned early to keep back from people, and it has left me alone more than I would choose', ids: [p.id] };
  if (want === 'sore' && m.grudge) return { text: `I do not let go; ${resentOf(p) > 0.03 ? 'what is done to me stays' : 'I have kept this one'}`, ids: [m.grudge.id] };
  return undefined;
}
