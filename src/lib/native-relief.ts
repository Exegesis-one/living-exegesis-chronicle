// How a person solves a hurt without being told what it is. Nobody here knows what thirst or cold is; a person only feels that a place has hurt them (their health fell there) and remembers it.
//  - Remember: each step the health lost is folded into a running memory of the place they were in.
//  - Move: when the place they are in has hurt more than they hope another would, they go. A place never visited is hoped to be a little better than the worst they know (more so for those who sense and range widely).
//    What they find there is remembered in turn, so they settle where it hurts least.
//  - Tell: people who meet trade what they remember of places, so one who has been to the water-place or the cold-place has told others before they go.
// No need is named. Thirst, hunger, cold and wounds all come through the same loss of health. Bounded engine posits; draws from the contact's own stream.
import type { NativeCivilization, NativePerson } from './native-civilization';
import { express } from './native-temperament';
import { noteMove } from './native-journey';

export const RELIEF = { on: false, HUNGER: 0.03, KEEP: 0.9, TELL: 0.25, HOPE: 0.7, BEAR: 0.012, GO: 0.35 };
const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));

/** Fold what this step cost (health lost) into the memory of where they are, then, if it is worse than they hope elsewhere, go. */
export function stepRelief(w: NativeCivilization, p: NativePerson, healthBefore: number, r: () => number) {
  if (!RELIEF.on || p.diedAt !== undefined || w.sites.length < 2) return;
  const mem = (p.hurt ??= {}), lost = Math.max(0, healthBefore - (p.health ?? 1)) + RELIEF.HUNGER * Math.max(0, 0.5 - (p.store ?? 1)), here = p.siteId; // an empty belly hurts too: a crowded place that cannot feed its people is remembered as one
  mem[here] = (mem[here] ?? 0) * RELIEF.KEEP + lost * (1 - RELIEF.KEEP) * 10;
  const now = mem[here]!; if (now < RELIEF.BEAR * 10) return;
  const known = Object.values(mem), worst = Math.max(...known), range = 0.5 + express(w, p, 'mobility') * 0.5 + express(w, p, 'sensing') * 0.5;
  const options = w.sites.filter(s => s.id !== here).map(s => ({ s, hurt: mem[s.id] ?? worst * RELIEF.HOPE })).sort((a, b) => a.hurt - b.hurt || (a.s.id < b.s.id ? -1 : 1));
  const best = options[0]; if (!best || best.hurt >= now * 0.8) return;
  if (r() >= RELIEF.GO * clamp(now - best.hurt, 0, 1) * range) return;
  const from = w.sites.find(s => s.id === here);
  noteMove(p, 'hurt'); p.siteId = best.s.id;
  w.records.push({ id: `went:${p.id}:${w.ticks}`, parents: [p.id], step: w.ticks, domain: 'body', process: 'went somewhere it hurt less', parts: ['template'], values: { was: now, hoped: best.hurt },
    reason: `${p.name} had been hurt too often at ${from?.name ?? 'where they were'} and went to ${best.s.name}.` });
}
/** Two people who meet trade what they remember of places, each drawing toward the other's memory. */
export function tellPlaces(a: NativePerson, b: NativePerson) {
  if (!RELIEF.on) return;
  const ma = (a.hurt ??= {}), mb = (b.hurt ??= {});
  for (const k of new Set([...Object.keys(ma), ...Object.keys(mb)])) {
    const x = ma[k], y = mb[k]; if (x === undefined) ma[k] = y!; else if (y === undefined) mb[k] = x; else { const m = (x + y) / 2; ma[k] = x + (m - x) * RELIEF.TELL * 2; mb[k] = y + (m - y) * RELIEF.TELL * 2; }
  }
}
