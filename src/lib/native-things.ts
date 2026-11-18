// Things have lives. A load fetched for someone, a tool made at a place, a practice shown to a visitor: each is kept as a thing with the events that
// happened to it, in order, and who they happened to. Nothing is told afterwards; an event is written when it happens (native-taste.ts when a sent
// person brings something back; native-ecology.ts when a way of getting a living is devised or shown to another place). Reading a thing back gives its
// biography: taken from where, shaped by whom, carried, given, taught on.
import type { NativeCivilization } from './native-civilization';

export type ThingKind = 'taken' | 'shaped' | 'carried' | 'given' | 'taught';
export interface ThingEvent { tick: number; kind: ThingKind; by: string; site: string; to?: string }
export interface Thing { id: string; /** what it is: a kind (life:...), a tool (by its process) or a practice */ ref: string; label: string; log: ThingEvent[] }
export const MAX_THINGS = 3000;

export function noteThing(w: NativeCivilization, id: string, ref: string, label: string, ev: Omit<ThingEvent, 'tick'>): Thing | undefined {
  const all = (w.things ??= []); let t = all.find(x => x.id === id);
  if (!t) { if (all.length >= MAX_THINGS) return; t = { id, ref, label, log: [] }; all.push(t); }
  t.log.push({ tick: w.ticks, ...ev }); return t;
}
/** Everything that has happened to things this person had a part in, oldest first. */
export const thingsOf = (w: NativeCivilization, personId: string) => (w.things ?? []).filter(t => t.log.some(e => e.by === personId || e.to === personId));
export const biographyOf = (w: NativeCivilization, id: string) => (w.things ?? []).find(t => t.id === id);
/** The words for one event, in the order it happened. */
export function eventText(w: NativeCivilization, t: Thing, e: ThingEvent, name: (id: string) => string): string {
  const site = (id: string) => w.sites.find(s => s.id === id)?.name ?? 'somewhere', who = name(e.by), to = e.to ? name(e.to) : '';
  return e.kind === 'taken' ? `${who} took it at ${site(e.site)}` : e.kind === 'shaped' ? `${who} made it at ${site(e.site)}` : e.kind === 'carried' ? `${who} carried it to ${site(e.site)}` : e.kind === 'given' ? `${who} gave it to ${to}` : `${who} showed ${to} how, at ${site(e.site)}`;
}
