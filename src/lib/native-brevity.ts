// How a name wears down and sharpens in use. Nobody decides it; two pressures, both from the people's own speaking:
//  - Economy: a name that is long and spoken of often is shortened. The unit that goes is the one that earns least: one of a run of the same unit first, else one from the middle, else the last.
//  - Confusion: two people of one place whose names are near enough to be mistaken are told apart: the one less spoken of takes a marker from whom they came (their parent's first unit).
// A change holds only if it does not make the name too like another's at the place; each is recorded, with what the name was. Bounded engine posits; draws from their own stream; nothing is assigned.
import { hash } from './library';
import { numeral } from './native-counting';
import type { NativeCivilization, NativePerson } from './native-civilization';

export const BREVITY = { on: false, CLIP: 0.05, TELL: 0.25, SAME: 0.78, ASK: 8, MAX: 4 };
export interface NameChange { was: string; at: number; why: 'shortened' | 'told apart' }
const u = (seed: number, tag: string, id: string, t: number) => (hash(`${seed}:${tag}:${id}:${t}`) % 100000) / 100000;
const units = (name: string) => name.split(' ').filter(Boolean);
/** 0..1: how alike two names are, as unit sequences (1 minus the edits needed over the longer length). */
export function nameLikeness(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0; const m = a.length, n = b.length, d: number[][] = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
  return 1 - d[m]![n]! / Math.max(m, n);
}
/** The unit to drop from a name: one of a run of the same unit, else a middle one, else the last. */
function dropIndex(us: string[], r: number): number {
  const run: number[] = []; for (let i = 1; i < us.length; i++) if (us[i] === us[i - 1]) run.push(i);
  if (run.length) return run[Math.floor(r * run.length)]!;
  if (us.length > 2) return 1 + Math.floor(r * (us.length - 2));
  return us.length - 1;
}
export function stepBrevity(w: NativeCivilization, tick: number) {
  if (!BREVITY.on) return;
  const seed = w.descent.seed, alive = w.people.filter(p => p.diedAt === undefined && p.name);
  const taken = new Set<string>([...w.people.map(p => p.name), ...w.sites.map(x => x.name)]); // names stay distinct across the whole world, the dead and the places included: a shortening that would collide is not made
  const talk = new Map<string, number>(); for (const e of w.episodes) { talk.set(e.actor, (talk.get(e.actor) ?? 0) + 1); if (e.listener !== e.actor) talk.set(e.listener, (talk.get(e.listener) ?? 0) + 1); }
  const spoken = (p: NativePerson) => talk.get(p.id) ?? 0, byId = new Map(w.people.map(p => [p.id, p])), bySite = new Map<string, NativePerson[]>(); for (const p of alive) (bySite.get(p.siteId) ?? bySite.set(p.siteId, []).get(p.siteId)!).push(p);
  const change = (p: NativePerson, to: string[], why: NameChange['why'], other?: NativePerson) => {
    const was = p.name; taken.delete(was); taken.add(to.join(' ')); p.names = [...(p.names ?? []), { was, at: tick, why }]; p.name = to.join(' ');
    w.records.push({ id: `name:${p.id}:${tick}`, parents: [p.id, ...(other ? [other.id] : [])], step: tick, domain: 'usage', process: why === 'shortened' ? 'a name shortened in use' : 'a name told apart from another', parts: ['tether'], values: { was: was.split(' ').length, now: to.length },
      reason: why === 'shortened' ? `It was said so often that ${was} wore down to ${p.name}.` : `${was} was taken for ${other?.name ?? 'another'}, and was told apart by whom they came from: ${p.name}.` });
  };
  for (const mates of bySite.values()) {
    const others = (p: NativePerson, to: string[]) => mates.filter(q => q.id !== p.id).reduce((a, q) => Math.max(a, nameLikeness(to, units(q.name))), 0);
    // Economy
    // Counting: once the people can say a number, a name that is a run of one unit said over is said as the unit and how many.
    for (const p of mates) { const us = units(p.name); let i = 0; while (i < us.length && us[i] === us[0]) i++; if (i < 3 || us.length !== i) continue; const num = numeral(w, i); if (!num || 1 + num.length >= i || u(seed, 'cnt', p.id, tick) >= 0.5) continue;
      const to = [us[0]!, ...num]; if (!taken.has(to.join(' ')) && others(p, to) < BREVITY.SAME) change(p, to, 'shortened'); }
    for (const p of mates) { const us = units(p.name); if (us.length < 3) continue; const n = spoken(p), press = (n / (n + BREVITY.ASK)) * Math.min(1, (us.length - 2) / 2 + 0.3);
      if (u(seed, 'clip', p.id, tick) >= BREVITY.CLIP * press * 4) continue; const to = us.filter((_, i) => i !== dropIndex(us, u(seed, 'clipat', p.id, tick))); if (to.length < 2 || taken.has(to.join(' ')) || others(p, to) >= BREVITY.SAME) continue; change(p, to, 'shortened'); }
    // Confusion
    for (let i = 0; i < mates.length; i++) for (let j = i + 1; j < mates.length; j++) {
      const a = mates[i]!, b = mates[j]!, la = units(a.name), lb = units(b.name); if (nameLikeness(la, lb) < BREVITY.SAME) continue;
      const [x, y] = spoken(a) <= spoken(b) ? [a, b] : [b, a], parent = byId.get(x.parentIds?.[0] ?? ''), mark = units(parent?.name ?? '')[0]; if (!parent || !mark || u(seed, 'tell', x.id, tick) >= BREVITY.TELL) continue;
      let to = [...units(x.name), mark]; if (to.length > BREVITY.MAX) to = [...units(x.name).slice(0, BREVITY.MAX - 1), mark]; if (taken.has(to.join(' ')) || others(x, to) >= BREVITY.SAME) continue; change(x, to, 'told apart', y); }
  }
}
