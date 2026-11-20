// A concept as a constellation: not a relation between two things but the focal thing with whatever keeps turning up around it in this
// person's own scenes (the form of the table, people sitting there, food on it). Members are optional and fuzzy: none is required, each
// has a weight, and a kind of member (food, person, place) is a slot filled by whatever has filled it, so the table is a table without a
// turkey. What the thing is for is not assigned; it shows in what recurs. Her lens shapes it: a flexible mind takes a looser association
// as belonging, a sceptical one needs a firmer one, a retentive one keeps old scenes longer, and what she felt in the scene colours the
// whole. Read-time only, from her own contacts; nothing is saved and no history invented. Thresholds are bounded engine hypotheses.
import type { NativeCivilization, NativePerson, NativeReceipt } from './native-civilization';
import { nativeConcepts } from './native-civilization';
import { lensOf } from './native-inner';

export const CONSTELLATION = { SCENE_GAP: 90, MIN_N: 2, LIFT: 1.6, LIFT_OPEN: 0.5, LIFT_SKEPTIC: 0.6, MAX_MEMBERS: 6, MIN_SCENES: 4, HALF_LIFE: 6000, HABIT_CAP: 12, ENTRENCH: 0.8 };
export interface Member { ref: string; kind: string; n: number; lift: number; weight: number; last: number }
export interface Constellation { focal: string; scenes: number; members: Member[]; /** the kinds that recur, with how many scenes held each: what the focal thing is, as she knows it */ slots: Record<string, number>; /** how the whole felt to her, from what she carried out of those scenes: her imprints on the focal thing and its members, averaged */ feel?: number[] }
export interface Scene { site: string; tick: number; members: Set<string>; weight: number }

/** The same thing is named many ways in the records (the word for a person, the person, a contact that was about them). One identity per thing, or nothing if the record id points at nothing she could meet. */
export function canon(w: NativeCivilization, ref: string): string | undefined {
  if (ref.startsWith('name:person:')) return ref.slice(5);
  if (ref.startsWith('name:site:')) return `site:${ref.slice(5)}`;
  const person = /(person:[a-z-]+:\d+)/.exec(ref)?.[1];
  if (ref.startsWith('bond:')) return person && w.people.some(x => x.id === person) ? person : undefined;
  if (ref.startsWith('contact:') || ref.startsWith('telling:')) { if (person && w.people.some(x => x.id === person)) return person; const id = /(contact:\d+)/.exec(ref)?.[1], e = id ? w.episodes.find(x => x.id === id) : undefined; return e ? canon(w, e.referent) : undefined; }
  if (ref.startsWith('wound:') || ref.startsWith('utter:') || ref.startsWith('estate:') || ref.startsWith('gift:') || ref.startsWith('death:') || ref.startsWith('birth:')) return undefined;
  return ref;
}
/** Her scenes: runs of her own contacts at one place; what happened to her (wounds, crafts, bonds, births, deeds); and the places she habitually met things and ate with whom. */
export function scenesOf(w: NativeCivilization, p: NativePerson): Scene[] {
  const mine = w.episodes.filter((e: NativeReceipt) => (e.actor === p.id || e.listener === p.id)).sort((a, b) => a.tick - b.tick), out: Scene[] = [];
  let cur: Scene | undefined;
  for (const e of mine) {
    const site = e.visitSiteId ?? e.siteId ?? w.people.find(x => x.id === e.actor)?.siteId ?? 'unknown';
    if (!cur || cur.site !== site || e.tick - cur.tick > CONSTELLATION.SCENE_GAP) { cur = { site, tick: e.tick, members: new Set([`site:${site}`]), weight: 1 }; out.push(cur); }
    cur.tick = e.tick; const rf = canon(w, e.referent); if (rf) cur.members.add(rf); cur.members.add(e.actor === p.id ? e.listener : e.actor);
  }
  const add = (site: string, tick: number, ...ms: (string | undefined)[]) => out.push({ site, tick, members: new Set([`site:${site}`, ...ms.map(x => x && canon(w, x)).filter((x): x is string => !!x)]), weight: 1 });
  for (const e of w.lifeEvents ?? []) if (e.personId === p.id || e.other === p.id) add(e.siteId, e.tick, e.other === p.id ? e.personId : e.other, e.ref, `event:${e.kind}`);
  for (const d of w.mores?.deeds ?? []) if (d.actor === p.id || d.victims.includes(p.id)) add(d.siteId, d.tick, d.actor, ...d.victims, `deed:${d.kind}`);
  for (const b of w.bonds ?? []) if (b.a === p.id || b.b === p.id) add(b.siteId, b.tick, b.a === p.id ? b.b : b.a, 'event:bond');
  for (const c of w.people) if (c.parentIds?.includes(p.id) && c.bornAt !== undefined) add(c.siteId, c.bornAt, c.id, c.parentIds.find(x => x !== p.id), 'event:birth');
  // What she knows only by being told: who told her, and of whom or what. Everyone she has heard of is someone she has some context for.
  for (const st of p.stories) if (st.kind === 'received' && st.fromId) { const ep = w.episodes.find(x => x.id === st.episodeId), rf = canon(w, st.referent ?? ep?.referent ?? ''); if (rf) out.push({ site: p.siteId, tick: ep?.tick ?? 0, weight: 1, members: new Set([`site:${p.siteId}`, st.fromId, rf, 'event:told']) }); }
  // Where she habitually met and ate things, with those who shared her roof: one scene per place, as heavy as the meetings.
  const mates = w.people.filter(x => x.id !== p.id && x.diedAt === undefined && p.home && x.home === p.home).map(x => x.id).slice(0, 4);
  for (const [ref, led] of Object.entries(p.ledger ?? {})) if (ref.startsWith('life:')) for (const [site, n] of Object.entries(led.at)) out.push({ site, tick: led.t1, weight: Math.min(CONSTELLATION.HABIT_CAP, n), members: new Set([`site:${site}`, ref, ...(site === p.siteId ? mates : []), ...(led.fed > 0 ? ['event:fed'] : [])]) });
  return out;
}
const kindOfRef = (w: NativeCivilization, ref: string) => ref.startsWith('site:') ? 'place' : ref.startsWith('person:') ? 'person' : ref.startsWith('event:') ? 'event' : ref.startsWith('deed:') ? 'deed' : ref.startsWith('cause:') ? 'cause' : w.people.some(x => x.id === ref) ? 'person' : nativeConcepts(w).get(ref)?.kind ?? 'thing';

/** What gathers round `focal` in her scenes: members whose company with it is stronger than chance (lift), recurring, and not older than her memory keeps. `prior` is what she saw there before: a thing she has already seen belong is easier to see belonging again. */
export function constellationOf(w: NativeCivilization, p: NativePerson, focal: string, scenes: Scene[] = scenesOf(w, p), opts: { upTo?: number; prior?: Set<string> } = {}): Constellation | undefined {
  const lens = lensOf(w, p), C = CONSTELLATION, upTo = opts.upTo ?? w.ticks, base = C.LIFT * (1 - C.LIFT_OPEN * (lens.openness - 0.5)) * (1 + C.LIFT_SKEPTIC * (lens.skepticism - 0.2));
  const sc = scenes.filter(s => s.tick <= upTo), N = sc.reduce((a, s) => a + s.weight, 0), withF = sc.filter(s => s.members.has(focal)), W = withF.reduce((a, s) => a + s.weight, 0);
  if (N < C.MIN_SCENES * 2 || W < C.MIN_SCENES) return undefined;
  const all = new Map<string, number>(), co = new Map<string, { n: number; last: number; w: number }>(), half = C.HALF_LIFE * (0.5 + lens.retention);
  for (const s of sc) for (const m of s.members) all.set(m, (all.get(m) ?? 0) + s.weight);
  for (const s of withF) for (const m of s.members) if (m !== focal) { const c = co.get(m) ?? { n: 0, last: 0, w: 0 }; c.n += s.weight; c.last = Math.max(c.last, s.tick); c.w += s.weight * 0.5 ** ((upTo - s.tick) / half); co.set(m, c); }
  const members: Member[] = [];
  for (const [ref, c] of co) { if (c.n < C.MIN_N) continue; const theta = base * (opts.prior?.has(ref) ? C.ENTRENCH : 1), lift = (c.n / W) / ((all.get(ref) ?? 1) / N); if (lift >= theta) members.push({ ref, kind: kindOfRef(w, ref), n: c.n, lift, weight: c.w / W, last: c.last }); }
  members.sort((a, b) => b.weight * Math.log1p(b.lift) - a.weight * Math.log1p(a.lift));
  const top = members.slice(0, C.MAX_MEMBERS), slots: Record<string, number> = {};
  for (const m of top) slots[m.kind] = (slots[m.kind] ?? 0) + m.n;
  const fs = [focal, ...top.map(m => m.ref)].map(r => p.felt?.[r]?.q).filter((q): q is number[] => !!q?.length), feel = fs.length ? fs[0]!.map((_, i) => fs.reduce((a, q) => a + (q[i] ?? 0), 0) / fs.length) : undefined;
  return { focal, scenes: withF.length, members: top, slots, ...(feel ? { feel } : {}) };
}
/** Her film of one concept: how she has seen it at three points of her life, each seen through what she had already seen. Members that stayed are entrenched, members that arrived are what later scenes added, members that went are what she stopped seeing there. */
export function filmOf(w: NativeCivilization, p: NativePerson, focal: string, epochs = 3): { upTo: number; c?: Constellation | undefined; gained: string[]; lost: string[] }[] {
  const scenes = scenesOf(w, p), ticks = scenes.map(s => s.tick), t0 = Math.min(...ticks), out: { upTo: number; c?: Constellation | undefined; gained: string[]; lost: string[] }[] = [];
  let prior = new Set<string>();
  for (let k = 1; k <= epochs; k++) {
    const upTo = Math.round(t0 + (w.ticks - t0) * k / epochs), c = constellationOf(w, p, focal, scenes, { upTo, prior }), now = new Set(c?.members.map(m => m.ref) ?? []);
    out.push({ upTo, c, gained: [...now].filter(r => !prior.has(r)), lost: [...prior].filter(r => !now.has(r)) }); prior = now;
  }
  return out;
}
